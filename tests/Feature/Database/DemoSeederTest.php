<?php

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoSeeder;
use Guixa\Catalog\Application\CreateProduct;
use Guixa\Membership\Application\GetHousehold;
use Guixa\Ordering\Application\GetReception;
use Guixa\Ordering\Application\PrepareCycleOpening;
use Guixa\Ordering\Application\SetOrderLine;
use Guixa\Ordering\Domain\CycleOfferRepository;
use Guixa\Shared\Application\ActorResolver;
use Guixa\Shared\Domain\Clock;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Laravel\Fortify\Fortify;
use Tests\Support\FrozenClock;

/**
 * A reception that exists: the demo also seeds producers outside every cycle, whose reception page answers 404.
 *
 * @return array{string, string} cycle id and producer id
 */
function settledReception(): array
{
    $sent = DB::table('cycle_producers')
        ->join('cycles', 'cycles.id', '=', 'cycle_producers.cycle_id')
        ->whereNotNull('cycles.settled_at')
        ->whereNotNull('cycle_producers.sent_at')
        ->first(['cycle_producers.cycle_id', 'cycle_producers.producer_id']);

    return [$sent->cycle_id, $sent->producer_id];
}

it('seeds a usable cooperative with accounts, orders, reception and pickups', function () {
    Mail::fake();
    $this->seed(DatabaseSeeder::class);

    expect(User::count())->toBe(13);
    $this->assertDatabaseCount('households', 5);
    $this->assertDatabaseCount('producers', 6);
    $this->assertDatabaseCount('products', 18);
    $this->assertDatabaseCount('cycles', 5);
    $this->assertDatabaseCount('orders', 12);
    expect(DB::table('order_lines')->count())->toBeGreaterThan(50);
    expect(DB::table('cycles')->whereNotNull('settled_at')->count())->toBe(1);
    expect(DB::table('baskets')->where('kind', 'weekly')->where('state', 'draft')->count())->toBe(2);
    expect(DB::table('baskets')->where('kind', 'weekly')->where('state', 'validated')->count())->toBe(1);
    expect(DB::table('baskets')->where('kind', 'weekly')->where('state', 'collected')->count())->toBe(1);
    expect(DB::table('received_totals')->count())->toBeGreaterThan(0);
    expect(DB::table('stock_movements')->count())->toBe(57);
    expect(DB::table('wallet_movements')->count())->toBeGreaterThanOrEqual(5);
    Mail::assertNothingSent();
});

it('seeds one reception in each state the dashboard lists and reads them without writing', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $cycle = DB::table('cycles')->whereNull('settled_at')->orderBy('pickup_date')->value('id');
    $producers = DB::table('producers')->orderBy('name')->pluck('id', 'name');
    $validated = $producers['Hort de la Vall'];
    $unopened = $producers['Forn del Barri'];
    $defaulted = $producers['La Formatgeria'];

    expect(DB::table('cycle_producers')->where('cycle_id', $cycle)->where('producer_id', $validated)->value('validated_at'))->not->toBeNull()
        ->and(DB::table('cycle_producers')->where('cycle_id', $cycle)->where('producer_id', $defaulted)->value('validated_at'))->toBeNull()
        ->and(DB::table('received_totals')->where('cycle_id', $cycle)->where('producer_id', $defaulted)->count())->toBeGreaterThan(0)
        ->and(DB::table('received_totals')->where('cycle_id', $cycle)->where('producer_id', $unopened)->count())->toBe(0);

    $totals = DB::table('received_totals')->count();
    $manager = User::query()->where('email', 'gestora@demo.guixa.test')->firstOrFail();
    $actions = collect($this->actingAs($manager)->get('/dashboard')->viewData('page')['props']['attention'])->keyBy('action');
    expect($actions['mark_distributed']->href)->toBe("/receptions/{$cycle}/{$validated}")
        ->and($actions['check_delivery_and_allocations']->count)->toBe(2)
        ->and(DB::table('received_totals')->count())->toBe($totals);

    // Nobody holds Receiver; Finance, which can receive and settle, is the demo account that sees the reception work.
    $finance = User::query()->where('email', 'anna@demo.guixa.test')->firstOrFail();
    $financeActions = collect($this->actingAs($finance)->get('/dashboard')->viewData('page')['props']['attention'])->pluck('action')->all();
    expect($financeActions)->toContain('check_delivery_and_allocations')->toContain('mark_distributed');
});

it('seeds one closed, ordered, unsent producer with an account as the manager\'s only manual send, and shows it to no other role (R9, S8)', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $cycle = DB::table('cycles')->whereNull('cancelled_at')->orderByDesc('pickup_date')->value('id');
    $manager = User::query()->where('email', 'gestora@demo.guixa.test')->firstOrFail();

    $sends = collect($this->actingAs($manager)->get('/dashboard')->viewData('page')['props']['attention'])->where('action', 'send_order');

    expect($sends)->toHaveCount(1)
        ->and($sends->first()->count)->toBe(1)
        ->and($sends->first()->href)->toBe('/manage/cycles');

    foreach (['anna@demo.guixa.test', 'biel@demo.guixa.test'] as $email) {
        app('auth')->forgetGuards();
        $user = User::query()->where('email', $email)->firstOrFail();
        expect(collect($this->actingAs($user)->get('/dashboard')->viewData('page')['props']['attention'])->pluck('action'))->not->toContain('send_order');
    }
});

it('shows Finance the demo cycle\'s drafts as validation work next to the pending collection', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $finance = User::query()->where('email', 'anna@demo.guixa.test')->firstOrFail();

    $actions = collect($this->actingAs($finance)->get('/dashboard')->viewData('page')['props']['attention'])->keyBy('action');

    expect($actions['validate_basket']->count)->toBe(2)
        ->and($actions['validate_basket']->href)->toBe('/finance/baskets')
        ->and($actions->has('collect_basket'))->toBeTrue()
        ->and($actions->has('prepare_basket'))->toBeFalse();
});

it('shows each demo role its own opportunity below no false task: member ordering, producer review, Catalogue maintenance (R11, S3, S10)', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $kinds = function (string $email) {
        app('auth')->forgetGuards();
        $user = User::query()->where('email', $email)->firstOrFail();

        return collect($this->actingAs($user)->get('/dashboard')->viewData('page')['props']['opportunities']);
    };

    $member = $kinds('carla@demo.guixa.test');
    expect($member->pluck('kind')->all())->toBe(['member_order'])
        ->and($member->first()->cutoffs)->not->toBeEmpty()
        ->and($kinds('hort@demo.guixa.test')->pluck('kind')->unique()->all())->toBe(['producer_summary'])
        ->and($kinds('biel@demo.guixa.test')->pluck('kind')->all())->toContain('catalogue_maintenance');
});

it('offers the inactive cake only in the open demo cycle without reactivating it in the catalogue (S94)', function () {
    $this->seed(DemoSeeder::class);
    $cycle = DB::table('cycles')->whereNull('cancelled_at')->orderByDesc('pickup_date')->value('id');
    $cake = DB::table('products')->where('name', 'Coca de sucre')->sole();
    expect($cake->active)->toBeFalse()
        ->and($cake->stock)->toBeFalse();
    $this->assertDatabaseCount('cycle_product_inclusions', 1);
    $this->assertDatabaseHas('cycle_product_inclusions', ['cycle_id' => $cycle, 'product_id' => $cake->id]);
    $member = User::query()->where('email', 'carla@demo.guixa.test')->firstOrFail();
    $order = $this->actingAs($member)->get("/cycles/{$cycle}/order")->assertOk()->viewData('page')['props']['order'];
    expect(collect($order->producers)->flatMap(fn ($row) => $row->products)->pluck('id'))->toContain($cake->id);

    // Listed is not enough: the baker must still be open in that cycle, so a member can actually order the cake.
    app(SetOrderLine::class)(app(ActorResolver::class)->forAccount($member->id), $cycle, $cake->id, '1');
    $this->assertDatabaseHas('order_lines', ['product_id' => $cake->id, 'ordered_quantity' => '1.000']);
});

/** @return array{string, array<string, string>, array<string, string>} latest cycle id, producer ids by name, product ids by name */
function demoReference(): array
{
    return [
        DB::table('cycles')->whereNull('cancelled_at')->orderByDesc('pickup_date')->value('id'),
        DB::table('producers')->pluck('id', 'name')->all(),
        DB::table('products')->pluck('id', 'name')->all(),
    ];
}

it('records a varied choice in the latest demo cycle: a baker leaving one bread out with the cake in, a grocer with none (R4a, S96)', function () {
    $this->seed(DemoSeeder::class);
    [$cycle, $producers, $products] = demoReference();

    $chosen = app(CycleOfferRepository::class)->chosenIn($cycle);

    $bakerChoice = array_values(array_filter($chosen, fn (string $id) => DB::table('products')->where('id', $id)->value('producer_id') === $producers['Forn del Barri']));
    $grocerChoice = array_filter($chosen, fn (string $id) => DB::table('products')->where('id', $id)->value('producer_id') === $producers['La Formatgeria']);
    sort($bakerChoice);
    $expectedBaker = [$products['Pa de pagès'], $products['Coca de sucre']];
    sort($expectedBaker);
    expect($bakerChoice)->toBe($expectedBaker)
        ->and($chosen)->not->toContain($products['Croissants'])
        ->and($grocerChoice)->toBe([])
        ->and(DB::table('cycle_producers')->where('cycle_id', $cycle)->where('producer_id', $producers['La Formatgeria'])->exists())->toBeTrue();
});

it('starts the next opening from the demo reference: baker preselected with one unchecked bread, a new product and the cake inactive, grocer preselected with nothing selected (S96)', function () {
    $this->seed(DemoSeeder::class);
    [$cycle, $producers] = demoReference();
    $manager = app(ActorResolver::class)->forAccount(User::query()->where('email', 'gestora@demo.guixa.test')->firstOrFail()->id);
    $active = DB::table('producers')->where('active', true)->pluck('name', 'id')->all();

    $opening = app(PrepareCycleOpening::class)($manager, $active, 4, null);
    $byName = collect($opening->producers)->keyBy('name');
    $product = fn (string $producer, string $name) => collect($byName[$producer]['products'])->keyBy('name')[$name];

    expect($opening->referenceCycleId)->toBe($cycle)
        ->and($byName['Forn del Barri']['preselected'])->toBeTrue()
        ->and($product('Forn del Barri', 'Pa de pagès'))->toMatchArray(['selected' => true, 'new' => false, 'active' => true])
        ->and($product('Forn del Barri', 'Croissants'))->toMatchArray(['selected' => false, 'new' => true, 'active' => true])
        ->and($product('Forn del Barri', 'Pa de sègol'))->toMatchArray(['selected' => false, 'new' => true, 'active' => true])
        ->and($product('Forn del Barri', 'Coca de sucre'))->toMatchArray(['selected' => false, 'new' => false, 'active' => false])
        ->and($byName['La Formatgeria']['preselected'])->toBeTrue()
        ->and(collect($byName['La Formatgeria']['products'])->where('selected', true))->toBeEmpty()
        ->and(collect($byName['La Formatgeria']['products'])->every(fn ($row) => $row['new'] && $row['active']))->toBeTrue()
        ->and($byName['Ramaderia Nova']['preselected'])->toBeFalse();
});

it('seeds an active producer with weekly products that is in no cycle, so a cycle offers to add it (R4a)', function () {
    $this->seed(DemoSeeder::class);
    $late = DB::table('producers')->where('name', 'Verdures de l’Horta')->first();

    expect($late->active)->toBeTrue()
        ->and(DB::table('products')->where('producer_id', $late->id)->where('active', true)->where('stock', false)->count())->toBe(3)
        ->and(DB::table('cycle_producers')->where('producer_id', $late->id)->count())->toBe(0);
});

it('seeds the Catalogue states', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $deactivated = DB::table('producers')->where('active', false)->pluck('id');
    $unsentCycle = DB::table('cycles')->whereNull('cancelled_at')->orderByDesc('pickup_date')->value('id');

    expect($deactivated)->toHaveCount(1)
        ->and(DB::table('cycle_producers')->where('producer_id', $deactivated->first())->count())->toBe(0);

    $remaining = DB::table('products')->where('producer_id', $deactivated->first())->where('stock', true)->sole();
    expect($remaining->active)->toBeTrue()
        ->and($remaining->name)->toBe('Mel de romaní')
        ->and(DB::table('stock_movements')->where('product_id', $remaining->id)->sum('quantity'))->toEqual('4.000');

    $inactiveProducts = DB::table('products')->where('active', false)->where('stock', false)->pluck('id');
    expect($inactiveProducts)->toHaveCount(2)
        ->and(DB::table('order_lines')->whereIn('product_id', $inactiveProducts)->count())->toBe(0);

    // Leaving a product out of the latest cycle's opening marks it unavailable there (S96): the one toggled product plus the
    // three left out, in no other cycle.
    $toggled = DB::table('products')->where('name', 'Tomàquets')->value('id');
    $leftOut = DB::table('products')->whereIn('name', ['Croissants', 'Formatge de cabra', 'Iogurt natural'])->pluck('id')->sort()->values()->all();
    expect(DB::table('product_unavailabilities')->count())->toBe(4)
        ->and(DB::table('product_unavailabilities')->where('cycle_id', $unsentCycle)->where('product_id', $toggled)->exists())->toBeTrue()
        ->and(DB::table('product_unavailabilities')->where('product_id', '<>', $toggled)->where('cycle_id', $unsentCycle)->pluck('product_id')->sort()->values()->all())->toBe($leftOut)
        ->and(DB::table('cycle_producers')->where('cycle_id', $unsentCycle)
            ->where('producer_id', DB::table('products')->where('id', $toggled)->value('producer_id'))
            ->value('sent_at'))->toBeNull();

    expect(DB::table('return_items')->count())->toBe(2)
        ->and(DB::table('return_items')->where('active', false)->count())->toBe(1);

    $this->actingAs(User::query()->where('email', 'biel@demo.guixa.test')->firstOrFail());
    $producer = DB::table('products')->where('id', $toggled)->value('producer_id');
    foreach (['/catalogue/producers', "/catalogue/producers/{$producer}/products", "/catalogue/producers/{$producer}/availability", '/catalogue/return-items'] as $path) {
        $this->get($path)->assertOk();
    }
});

it('seeds the same tomato in two editable cycles with its own availability in each (T64, S40)', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $tomato = DB::table('products')->where('name', 'Tomàquets')->sole();

    $this->actingAs(User::query()->where('email', 'biel@demo.guixa.test')->firstOrFail());
    $cycles = $this->get("/catalogue/producers/{$tomato->producer_id}/availability")->assertOk()->viewData('page')['props']['cycles'];

    expect(collect($cycles)->map(fn (array $cycle) => [
        $cycle['canChange'],
        collect($cycle['products'])->firstWhere('productId', $tomato->id)['available'],
    ])->all())->toBe([[true, true], [true, false]]);
});

it('seeds the Producer states', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $producers = DB::table('producers')->pluck('id', 'name');
    $hort = $producers['Hort de la Vall'];
    $movements = fn (string $productId) => DB::table('stock_movements')->where('product_id', $productId)->count();

    $empty = DB::table('producers')->whereNotIn('id', DB::table('products')->select('producer_id'))->where('active', true)->pluck('id');
    expect($empty)->toHaveCount(1)
        ->and(DB::table('cycle_producers')->where('producer_id', $empty->first())->count())->toBe(0)
        ->and(DB::table('users')->where('producer_id', $empty->first())->count())->toBe(1);

    $stock = DB::table('products')->where('producer_id', $hort)->where('stock', true)->get()->keyBy('name');
    $long = $stock->first(fn ($product) => strlen($product->name) >= 60);
    expect($long)->not->toBeNull()
        ->and(strlen($long->unit))->toBeGreaterThanOrEqual(20)
        ->and($movements($long->id))->toBe(0)
        ->and($long->active)->toBeTrue();

    $soldOut = $stock['Llenties de la Cerdanya'];
    expect($soldOut->active)->toBeTrue()
        ->and($movements($soldOut->id))->toBe(2)
        ->and((float) DB::table('stock_movements')->where('product_id', $soldOut->id)->sum('quantity'))->toBe(0.0);
    expect($stock->where('active', false)->keys()->all())->toBe(['Fesols de Santa Pau'])
        ->and($movements($stock['Fesols de Santa Pau']->id))->toBe(1);

    $longHistory = $stock['Arròs integral'];
    expect($movements($longHistory->id))->toBeGreaterThanOrEqual(52)
        ->and($movements($stock['Cigrons cuits']->id))->toBe(1);

    $inactiveWeekly = DB::table('products')->where('stock', false)->where('active', false)->get();
    expect($inactiveWeekly->pluck('name')->sort()->values()->all())->toBe(['Coca de recapte', 'Coca de sucre'])
        ->and($inactiveWeekly->pluck('producer_id')->unique()->all())->toBe([$producers['Forn del Barri']])
        ->and(DB::table('order_lines')->whereIn('product_id', $inactiveWeekly->pluck('id'))->count())->toBe(0);
});

it('seeds a member whose invitation is pending and past its validity, so the household detail shows an expired invitation (R39, S31)', function () {
    $this->seed(DemoSeeder::class);
    $manager = app(ActorResolver::class)->forAccount(User::query()->where('email', 'gestora@demo.guixa.test')->firstOrFail()->id);

    $expired = collect(DB::table('households')->pluck('id'))
        ->flatMap(fn (string $householdId) => app(GetHousehold::class)($manager, $householdId)->members)
        ->filter(fn ($member) => $member->invitationPending && $member->invitationExpired);

    expect($expired)->toHaveCount(1);
});

it('seeds one cancelled basket of an active household without touching the weekly baskets (R39, S36)', function () {
    $this->seed(DemoSeeder::class);

    $basket = DB::table('baskets')->whereNotNull('cancelled_at')->get()->sole();

    expect($basket->state)->toBe('cancelled')
        ->and($basket->kind)->not->toBe('weekly')
        ->and(DB::table('households')->where('id', $basket->household_id)->value('deactivated_at'))->toBeNull();
});

it('seeds one cancelled cycle dated after the live ones, with no live order (R39, S35)', function () {
    $this->seed(DemoSeeder::class);

    $cancelled = DB::table('cycles')->whereNotNull('cancelled_at')->get()->sole();

    expect($cancelled->pickup_date)->toBeGreaterThan(DB::table('cycles')->whereNull('cancelled_at')->max('pickup_date'))
        ->and(DB::table('orders')->where('cycle_id', $cancelled->id)->whereNull('cancelled_at')->count())->toBe(0);
});

it('seeds one product of an unvalidated reception whose received total differs from what is allocated (R39, S36)', function () {
    $this->seed(DemoSeeder::class);
    $manager = app(ActorResolver::class)->forAccount(User::query()->where('email', 'gestora@demo.guixa.test')->firstOrFail()->id);
    $unvalidated = DB::table('cycle_producers')->whereNull('validated_at')->whereNotNull('sent_at')
        ->whereIn('cycle_id', DB::table('cycles')->whereNull('settled_at')->whereNull('cancelled_at')->select('id'))
        ->get(['cycle_id', 'producer_id']);

    $unbalanced = $unvalidated
        ->flatMap(fn ($row) => app(GetReception::class)($manager, $row->cycle_id, $row->producer_id)->products)
        ->reject(fn ($product) => $product->balancedForDistribution);

    expect($unbalanced)->toHaveCount(1);
});

it('seeds staff role holders besides the manager', function () {
    $this->seed(DemoSeeder::class);

    $holders = DB::table('account_roles')->join('users', 'users.id', '=', 'account_roles.user_id')
        ->whereIn('role', ['finance', 'catalogue', 'receiver'])
        ->orderBy('users.email')->get()->groupBy('role')->map(fn ($rows) => $rows->pluck('email')->all())->sortKeys()->all();

    expect($holders)->toBe([
        'catalogue' => ['biel@demo.guixa.test'],
        'finance' => ['anna@demo.guixa.test'],
    ]);
    expect(DB::table('role_changes')->count())->toBe(2);
});

it('seeds the Manager states: a role with no holder, a deactivated household and a deactivated member account (R27)', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $manager = User::query()->where('email', 'gestora@demo.guixa.test')->firstOrFail();

    $groups = collect($this->actingAs($manager)->get('/manage/roles')->viewData('page')['props']['groups'])->keyBy('role');
    expect($groups['receiver']->holders)->toBe([])
        ->and($groups->only(['manager', 'finance', 'catalogue'])->every(fn ($group) => $group->holders !== []))->toBeTrue();

    $household = DB::table('households')->whereNotNull('deactivated_at')->get();
    expect($household)->toHaveCount(1)
        ->and(DB::table('users')->where('household_id', $household->first()->id)->count())->toBe(0);
    $this->get("/manage/households/{$household->first()->id}")->assertOk();

    $account = DB::table('users')->whereNotNull('deactivated_at')->get();
    expect($account)->toHaveCount(1)
        ->and($account->first()->household_id)->toBeNull()
        ->and(DB::table('users')->where('email', 'anna@demo.guixa.test')->value('household_id'))->not->toBeNull();
    $accounts = collect($this->get('/manage/accounts')->viewData('page')['props']['accounts'])->keyBy('email');
    expect($accounts['jan@demo.guixa.test']->active)->toBeFalse()
        ->and($accounts['anna@demo.guixa.test']->active)->toBeTrue();
});

it('seeds one account with confirmed two-factor and no passkey, shown by the Security settings (R27, S25)', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();

    $enabled = User::query()->whereNotNull('two_factor_secret')->get();
    expect($enabled)->toHaveCount(1)
        ->and($enabled->first()->email)->toBe('dos-factors@demo.guixa.test')
        ->and($enabled->first()->household_id)->toBeNull()
        ->and(json_decode(Fortify::currentEncrypter()->decrypt($enabled->first()->two_factor_recovery_codes)))->toHaveCount(8);

    $props = $this->actingAs($enabled->first())->withSession(['auth.password_confirmed_at' => time()])
        ->get('/settings/security')->assertOk()->viewData('page')['props'];
    expect($props['twoFactorEnabled'])->toBeTrue()
        ->and($props['passkeys'])->toBe([]);
});

it('shows the combined member and Finance demo account one collection group, the unlinked account an explanation, and caught-up members their opportunity instead (S1, S10, R14)', function () {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();
    $props = function (string $email) {
        app('auth')->forgetGuards();

        return $this->actingAs(User::query()->where('email', $email)->firstOrFail())->get('/dashboard')->viewData('page')['props'];
    };

    $combined = $props('anna@demo.guixa.test');
    $collections = collect($combined['attention'])->where('action', 'collect_basket');
    expect($collections)->toHaveCount(1)
        ->and($combined['can']['showCaughtUp'])->toBeFalse()
        ->and(collect($combined['attention'])->pluck('key')->unique()->count())->toBe(count($combined['attention']));

    $unlinked = $props('eva@demo.guixa.test');
    expect($unlinked['attention'])->toBe([])
        ->and($unlinked['opportunities'])->toBe([])
        ->and($unlinked['can'])->toMatchArray(['showCaughtUp' => false, 'showNoContext' => true])
        ->and(DB::table('users')->where('email', 'eva@demo.guixa.test')->value('household_id'))->toBeNull()
        ->and(DB::table('account_roles')->join('users', 'users.id', '=', 'account_roles.user_id')->where('email', 'eva@demo.guixa.test')->count())->toBe(0);

    foreach (['carla@demo.guixa.test', 'david@demo.guixa.test'] as $email) {
        $caughtUp = $props($email);
        expect($caughtUp['attention'])->toBe([])
            ->and($caughtUp['can'])->toMatchArray(['showCaughtUp' => true, 'showNoContext' => false])
            ->and(collect($caughtUp['opportunities'])->pluck('kind')->all())->toBe(['member_order']);
    }
});

it('lets every demo role log in and open its main screens', function (string $email, array $paths) {
    $this->seed(DemoSeeder::class);
    $this->withoutVite();

    $this->post('/login', ['email' => $email, 'password' => 'password'])->assertRedirect();
    $this->assertAuthenticatedAs(User::query()->where('email', $email)->firstOrFail());

    foreach ($paths as $path) {
        $this->get($path)->assertOk();
    }

    if ($email === 'anna@demo.guixa.test') {
        foreach (DB::table('cycles')->pluck('id') as $cycleId) {
            $this->get(route('orders.edit', $cycleId))->assertOk();
        }
        $this->get(route('receptions.show', settledReception()))->assertOk();
    }
    if ($email === 'gestora@demo.guixa.test') {
        $this->get(route('receptions.show', settledReception()))->assertOk();
        $this->get('/manage/cycles/'.DB::table('cycles')->whereNull('cancelled_at')->orderByDesc('pickup_date')->value('id'))->assertOk();
        $this->get('/manage/stock/'.DB::table('products')->where('name', 'Arròs integral')->value('id').'/movements')->assertOk();
    }
    if ($email === 'hort@demo.guixa.test') {
        $cycle = DB::table('cycles')->orderBy('pickup_date')->value('id');
        $history = '/producer/stock/'.DB::table('products')->where('name', 'Arròs integral')->value('id').'/movements';
        foreach (['/producer/cutoff', "/producer/cycles/{$cycle}", $history] as $path) {
            $this->get($path)->assertOk();
        }
        expect(data_get($this->get("{$history}?page=2")->assertOk()->viewData('page')['props'], 'history.lines'))->not->toBeEmpty();
    }
})->with([
    'manager' => ['gestora@demo.guixa.test', ['/dashboard', '/manage/households', '/manage/producers', '/manage/cycles', '/manage/stock', '/manage/roles', '/manage/accounts', '/manage/settings']],
    'member and Finance' => ['anna@demo.guixa.test', ['/dashboard', '/', '/wallet', '/receptions']],
    'catalogue' => ['biel@demo.guixa.test', ['/dashboard', '/catalogue/producers']],
    'producer' => ['hort@demo.guixa.test', ['/dashboard', '/producer/products']],
    'producer without products' => ['sense-productes@demo.guixa.test', ['/dashboard', '/producer/products']],
]);

it('can be repeated without duplicating data or resetting demo edits', function () {
    $this->seed(DemoSeeder::class);
    $manager = User::query()->where('email', 'gestora@demo.guixa.test')->firstOrFail();
    $manager->forceFill(['email' => 'changed-manager@example.test'])->save();
    $user = User::query()->where('email', 'anna@demo.guixa.test')->firstOrFail();
    $user->forceFill(['name' => 'Updated demo member', 'password' => 'changed-password'])->save();
    $cycle = DB::table('cycles')->whereNull('cancelled_at')->orderByDesc('pickup_date')->value('id');
    $product = DB::table('products')->where('name', 'Pa de pagès')->value('id');
    app(SetOrderLine::class)(app(ActorResolver::class)->forAccount($user->id), $cycle, $product, '3');
    $tables = ['users', 'households', 'producers', 'products', 'cycles', 'orders', 'order_lines', 'wallet_movements', 'stock_movements', 'received_totals', 'return_items', 'product_unavailabilities', 'cycle_product_inclusions', 'cycle_producer_offers', 'invitations', 'baskets'];
    $counts = array_map(fn (string $table) => DB::table($table)->count(), $tables);
    $secret = DB::table('users')->whereNotNull('two_factor_secret')->value('two_factor_secret');

    $this->seed(DemoSeeder::class);

    expect(DB::table('users')->whereNotNull('two_factor_secret')->pluck('two_factor_secret')->all())->toBe([$secret]);

    expect(array_map(fn (string $table) => DB::table($table)->count(), $tables))->toBe($counts)
        ->and(DB::table('cycle_producer_offers')->distinct()->count('cycle_id'))->toBe(5);
    expect($manager->fresh()->email)->toBe('changed-manager@example.test');
    expect($user->fresh()->name)->toBe('Updated demo member');
    expect(Hash::check('changed-password', $user->fresh()->password))->toBeTrue();
    $order = DB::table('orders')->where('cycle_id', $cycle)->where('household_id', $user->household_id)->value('id');
    $this->assertDatabaseHas('order_lines', ['order_id' => $order, 'product_id' => $product, 'ordered_quantity' => '3.000']);
});

it('preserves existing data and uses free dates in the configured pickup weekday and timezone, also for the cancelled cycle', function () {
    $this->app->instance(Clock::class, new FrozenClock('2026-10-29 23:30', 'Pacific/Auckland'));
    $existing = User::factory()->manager()->create(['email' => 'existing@example.test']);
    DB::table('cooperative_settings')->where('id', 1)->update(['pickup_weekday' => 2]);
    // The first date and the one after the third free demo date are taken, so the cancelled cycle must skip it.
    $existingCycles = ['2026-11-03' => (string) Str::uuid7(), '2026-12-01' => (string) Str::uuid7()];
    foreach ($existingCycles as $date => $id) {
        DB::table('cycles')->insert(['id' => $id, 'pickup_date' => $date]);
    }

    $this->seed(DemoSeeder::class);

    expect(User::query()->findOrFail($existing->id)->email)->toBe('existing@example.test');
    foreach ($existingCycles as $date => $id) {
        $this->assertDatabaseHas('cycles', ['id' => $id, 'pickup_date' => $date]);
    }
    expect(DB::table('cooperative_settings')->value('pickup_weekday'))->toBe(2);
    $demo = DB::table('cycles')->whereNotIn('id', $existingCycles);
    expect((clone $demo)->whereNull('cancelled_at')->orderBy('pickup_date')->pluck('pickup_date')->all())->toBe(['2026-11-10', '2026-11-17', '2026-11-24', '2026-12-08'])
        ->and((clone $demo)->whereNotNull('cancelled_at')->pluck('pickup_date')->all())->toBe(['2026-12-15']);
});

it('refuses to create demo credentials outside local and testing environments', function () {
    $this->app->instance('env', 'production');

    expect(fn () => app(DemoSeeder::class)->run())->toThrow(LogicException::class);
    $this->assertDatabaseCount('users', 0);
    $this->assertDatabaseCount('households', 0);
});

it('rolls back the entire demo when one part cannot be created', function () {
    $this->app->bind(CreateProduct::class, fn () => throw new LogicException('Demo product failed.'));

    expect(fn () => app(DemoSeeder::class)->run())->toThrow(LogicException::class, 'Demo product failed.');

    foreach (['users', 'account_roles', 'households', 'producers', 'products', 'cycles', 'orders', 'wallet_movements'] as $table) {
        $this->assertDatabaseCount($table, 0);
    }
    expect(DB::table('cooperative_settings')->value('pickup_weekday'))->toBeNull();
});
