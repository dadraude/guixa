<?php

use Carbon\CarbonImmutable;
use Guixa\Catalog\Infrastructure\Persistence\ProducerModel;
use Guixa\Catalog\Infrastructure\Persistence\ProductModel;
use Guixa\Ordering\Domain\CooperativeSettings;
use Guixa\Shared\Domain\Clock;
use Guixa\Shared\Domain\Role;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\FrozenClock;

afterEach(fn () => CarbonImmutable::setTestNow());

/** The first date at least a week ahead that falls on the given ISO weekday, in the cooperative's timezone. */
function upcoming(int $isoWeekday = 6): CarbonImmutable
{
    $date = CarbonImmutable::now(config('guixa.timezone'))->startOfDay()->addDays(7);

    while ($date->dayOfWeekIso !== $isoWeekday) {
        $date = $date->addDay();
    }

    return $date;
}

function pickupOnSaturdays(): void
{
    DB::table('cooperative_settings')->where('id', 1)->update(['pickup_weekday' => 6]);
}

function cyclesBaker(array $overrides = []): ProducerModel
{
    return ProducerModel::query()->create([
        'name' => 'Baker', 'active' => true, 'cutoff_days_before' => 3, 'cutoff_time' => '20:00', ...$overrides,
    ]);
}

function cycleChoice(ProducerModel $producer, string $name, bool $active = true, bool $stock = false): string
{
    return ProductModel::query()->create([
        'name' => $name, 'producer_id' => $producer->id, 'active' => $active, 'stock' => $stock,
        'unit' => 'piece', 'variable' => false, 'price_cents' => 100,
    ])->id;
}

it('offers a free pickup and only weekly choices then opens with the confirmed selection (S94)', function () {
    $this->app->instance(Clock::class, new FrozenClock('2026-10-22 10:00'));
    pickupOnSaturdays();
    $baker = cyclesBaker();
    $bread = cycleChoice($baker, 'Bread');
    $cake = cycleChoice($baker, 'Cake', active: false);
    $roll = cycleChoice($baker, 'Roll');
    cycleChoice($baker, 'Flour', stock: true);
    cycleChoice($baker, 'Sugar', active: false, stock: true);
    $manager = accountWith(Role::Manager);
    $this->actingAs($manager)->get('/manage/cycles')->assertInertia(fn (Assert $page) => $page
        ->where('suggestedPickupDate', '2026-10-24')
        ->where('producers.0.id', $baker->id)
        ->has('producers.0.products', 3)
        ->where('producers.0.products.0.id', $bread)
        ->where('producers.0.products.0.active', true)
        ->where('producers.0.products.1.id', $cake)
        ->where('producers.0.products.1.active', false)
        ->where('producers.0.products.1.unit', 'piece')
        ->where('producers.0.products.2.id', $roll));

    $this->actingAs($manager)->post('/manage/cycles', [
        'pickup_date' => '2026-10-24', 'producer_ids' => [$baker->id],
        'included_product_ids' => [$cake], 'excluded_product_ids' => [$roll],
    ])->assertRedirect('/manage/cycles')->assertSessionHasNoErrors();
    $cycle = DB::table('cycles')->sole()->id;
    $this->assertDatabaseHas('products', ['id' => $cake, 'active' => false]);
    $this->assertDatabaseHas('products', ['id' => $roll, 'active' => true]);
    $this->assertDatabaseHas('cycle_product_inclusions', ['cycle_id' => $cycle, 'product_id' => $cake]);
    $this->assertDatabaseHas('product_unavailabilities', ['cycle_id' => $cycle, 'product_id' => $roll]);
    $this->actingAs($manager)->get('/manage/cycles')->assertInertia(fn (Assert $page) => $page
        ->where('suggestedPickupDate', '2026-10-31'));

    $member = accountWith(Role::Member);
    $this->actingAs($member)->get("/cycles/{$cycle}/order")->assertInertia(fn (Assert $page) => $page
        ->has('order.producers.0.products', 2)
        ->where('order.producers.0.products.0.id', $bread)
        ->where('order.producers.0.products.1.id', $cake));
    $this->actingAs($member)->put("/cycles/{$cycle}/order/lines/{$cake}", ['quantity' => '2'])->assertSessionHasNoErrors();
    $this->actingAs($member)->put("/cycles/{$cycle}/order/lines/{$roll}", ['quantity' => '1'])->assertSessionHasErrors('domain');
    $sameRoll = strtoupper($roll);
    $this->actingAs($member)->put("/cycles/{$cycle}/order/lines/{$sameRoll}", ['quantity' => '1'])->assertSessionHasErrors('domain');
    expect(DB::table('order_lines')->pluck('product_id')->all())->toBe([$cake]);
});

it('keeps an included product out of weekly orders if it becomes stock before first use (R3, S94)', function () {
    pickupOnSaturdays();
    $baker = cyclesBaker();
    $cake = cycleChoice($baker, 'Cake', active: false);
    $manager = accountWith(Role::Manager);
    $this->actingAs($manager)->post('/manage/cycles', [
        'pickup_date' => upcoming()->toDateString(), 'producer_ids' => [$baker->id],
        'included_product_ids' => [$cake],
    ])->assertSessionHasNoErrors();
    $cycle = DB::table('cycles')->sole()->id;
    $this->actingAs($manager)->put("/catalogue/products/{$cake}/classification", ['stock' => true])->assertSessionHasNoErrors();
    $this->assertDatabaseHas('products', ['id' => $cake, 'stock' => true]);
    $member = accountWith(Role::Member);
    $this->actingAs($member)->get("/cycles/{$cycle}/order")
        ->assertInertia(fn (Assert $page) => $page->has('order.producers.0.products', 0));
    $this->actingAs($member)->put("/cycles/{$cycle}/order/lines/{$cake}", ['quantity' => '1'])->assertSessionHasErrors('domain');
    $this->assertDatabaseCount('order_lines', 0);
});

it('rolls back both choices and participants when saving the permanent weekday fails (R4a, R4c, S95)', function () {
    $baker = cyclesBaker();
    $bread = cycleChoice($baker, 'Bread');
    $cake = cycleChoice($baker, 'Cake', active: false);
    $settings = Mockery::mock(CooperativeSettings::class);
    $settings->shouldReceive('pickupWeekday')->andReturnNull();
    $settings->shouldReceive('changePickupWeekday')->once()->andThrow(new RuntimeException('Settings write failed'));
    $this->app->instance(CooperativeSettings::class, $settings);
    $this->withoutExceptionHandling();

    expect(fn () => $this->actingAs(accountWith(Role::Manager))->post('/manage/cycles', [
        'pickup_date' => upcoming()->toDateString(), 'pickup_weekday' => 6, 'permanent' => '1',
        'producer_ids' => [$baker->id], 'included_product_ids' => [$cake], 'excluded_product_ids' => [$bread],
    ]))->toThrow(RuntimeException::class, 'Settings write failed');

    $this->assertDatabaseCount('cycles', 0);
    $this->assertDatabaseCount('cycle_producers', 0);
    $this->assertDatabaseCount('cycle_product_inclusions', 0);
    $this->assertDatabaseCount('product_unavailabilities', 0);
});

it('refuses stock and foreign choices without creating a partial cycle or changing the weekday (S95)', function (string $choice) {
    $baker = cyclesBaker();
    $bread = cycleChoice($baker, 'Bread');
    $invalid = match ($choice) {
        'stock' => cycleChoice($baker, 'Stock', active: false, stock: true),
        'other' => cycleChoice(cyclesBaker(['name' => 'Other']), 'Cake', active: false),
        'active' => cycleChoice($baker, 'Active'),
        'missing' => fake()->uuid(),
    };
    $this->actingAs(accountWith(Role::Manager))->from('/manage/cycles')->post('/manage/cycles', [
        'pickup_date' => upcoming()->toDateString(), 'pickup_weekday' => 6, 'permanent' => '1',
        'producer_ids' => [$baker->id], 'included_product_ids' => [$invalid], 'excluded_product_ids' => [$bread],
    ])->assertSessionHasErrors(['domain' => __('errors.InvalidCycleProductSelection')]);

    $this->assertDatabaseCount('cycles', 0);
    $this->assertDatabaseCount('cycle_producers', 0);
    $this->assertDatabaseCount('product_unavailabilities', 0);
    $this->assertDatabaseCount('cycle_product_inclusions', 0);
    expect(DB::table('cooperative_settings')->value('pickup_weekday'))->toBeNull();
})->with(['stock', 'other', 'active', 'missing']);

it('requires lists of distinct product ids for the cycle exceptions (S95)', function () {
    $id = fake()->uuid();
    $this->actingAs(accountWith(Role::Manager))->post('/manage/cycles', [
        'pickup_date' => upcoming()->toDateString(), 'pickup_weekday' => 6, 'permanent' => '0',
        'included_product_ids' => ['not-an-id'], 'excluded_product_ids' => [$id, $id],
    ])->assertSessionHasErrors(['included_product_ids.0', 'excluded_product_ids.1']);
    $this->assertDatabaseCount('cycles', 0);
});

it('prepares the opening from the reference cycle only when the page asks for it (R4a, S96)', function () {
    $this->app->instance(Clock::class, new FrozenClock('2026-10-22 10:00'));
    pickupOnSaturdays();
    $baker = cyclesBaker();
    $bread = cycleChoice($baker, 'Bread');
    $roll = cycleChoice($baker, 'Roll');
    $stopped = cyclesBaker(['name' => 'Dairy']);
    $manager = accountWith(Role::Manager);
    $this->actingAs($manager)->post('/manage/cycles', [
        'pickup_date' => '2026-10-31', 'producer_ids' => [$baker->id, $stopped->id], 'excluded_product_ids' => [$roll],
    ])->assertRedirect('/manage/cycles');
    $stopped->update(['active' => false]); // Took part in the reference cycle, but only active producers are offered (R4a).
    $cycle = DB::table('cycles')->sole()->id;

    $this->actingAs($manager)->get('/manage/cycles')->assertInertia(fn (Assert $page) => $page
        ->has('producers')
        ->missing('opening')
        ->reloadOnly('opening', fn (Assert $reload) => $reload
            ->where('opening.referenceCycleId', $cycle)
            ->where('opening.weekday', 6)
            ->where('opening.suggestedPickupDate', '2026-10-24')
            ->has('opening.producers', 1)
            ->where('opening.producers.0.id', $baker->id)
            ->where('opening.producers.0.name', 'Baker')
            ->where('opening.producers.0.preselected', true)
            ->where('opening.producers.0.products.0', ['id' => $bread, 'name' => 'Bread', 'unit' => 'piece', 'active' => true, 'selected' => true, 'new' => false])
            ->where('opening.producers.0.products.1.id', $roll)
            ->where('opening.producers.0.products.1.selected', false)
            ->where('opening.producers.0.products.1.new', true)));
});

it('keeps the cycle and settings pages to managers', function (string $method, string $uri) {
    $baker = cyclesBaker();
    $cycleId = (string) fake()->uuid();
    DB::table('cycles')->insert(['id' => $cycleId, 'pickup_date' => upcoming()->toDateString()]);
    $uri = str_replace(['{cycle}', '{producer}'], [$cycleId, $baker->id], $uri);

    $this->{$method}($uri)->assertRedirect(route('login'));
    $this->actingAs(accountWith(Role::Member, Role::Producer))->{$method}($uri)->assertForbidden();
})->with([
    ['get', '/manage/cycles'],
    ['post', '/manage/cycles'],
    ['post', '/manage/cycles/{cycle}/producers/{producer}'],
    ['get', '/manage/settings'],
    ['put', '/manage/settings/pickup-weekday'],
]);

it('shows no pickup weekday until one is set, and lets a manager change it (R4c)', function () {
    $manager = accountWith(Role::Manager);

    $this->actingAs($manager)->get('/manage/settings')
        ->assertInertia(fn (Assert $page) => $page
            ->component('Manage/Settings')
            ->where('pickupWeekday', null));

    $this->actingAs($manager)->put('/manage/settings/pickup-weekday', ['pickup_weekday' => 5])
        ->assertRedirect();

    expect(DB::table('cooperative_settings')->value('pickup_weekday'))->toBe(5);
});

it('rejects a pickup weekday outside Monday to Sunday (R4c)', function (mixed $weekday) {
    $this->actingAs(accountWith(Role::Manager))
        ->put('/manage/settings/pickup-weekday', ['pickup_weekday' => $weekday])
        ->assertSessionHasErrors('pickup_weekday');

    expect(DB::table('cooperative_settings')->value('pickup_weekday'))->toBeNull();
})->with([0, 8, 'saturday', null]);

it('opens a cycle with its participants and shows its cutoffs (R4, R4a, R5, S6)', function () {
    CarbonImmutable::setTestNow('2026-10-28T22:38:00+00:00');
    $this->app->instance(Clock::class, new FrozenClock('2026-10-28T22:38:00+00:00', config('guixa.timezone')));
    pickupOnSaturdays();
    $baker = cyclesBaker();
    $date = upcoming();

    $this->actingAs(accountWith(Role::Manager))
        ->post('/manage/cycles', ['pickup_date' => $date->toDateString(), 'producer_ids' => [$baker->id]])
        ->assertRedirect('/manage/cycles');

    $cutoff = $date->subDays(3)->setTime(20, 0);
    $this->actingAs(accountWith(Role::Manager))->get('/manage/cycles')
        ->assertInertia(fn (Assert $page) => $page
            ->component('Manage/Cycles/Index')
            ->has('cycles', 1)
            ->where('cycles.0.pickupDate', $date->toDateString())
            ->has('cycles.0.participants', 1)
            ->where('cycles.0.participants.0.producerId', $baker->id)
            ->where('cycles.0.participants.0.producerName', 'Baker')
            ->where('cycles.0.participants.0.participating', true)
            ->where('cycles.0.participants.0.cutoff', $cutoff->format('c')));
});

it('opens a cycle with no participants (R4a)', function () {
    pickupOnSaturdays();
    $this->actingAs(accountWith(Role::Manager))
        ->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()])
        ->assertRedirect('/manage/cycles');

    expect(DB::table('cycles')->count())->toBe(1)
        ->and(DB::table('cycle_producers')->count())->toBe(0);
});

it('offers only active producers to take part in a cycle (R4a, S50)', function () {
    pickupOnSaturdays();
    cyclesBaker();
    cyclesBaker(['name' => 'Retired', 'active' => false]);

    $this->actingAs(accountWith(Role::Manager))->get('/manage/cycles')
        ->assertInertia(fn (Assert $page) => $page
            ->has('producers', 1)
            ->where('producers.0.name', 'Baker')
            ->where('pickupWeekday', 6));
});

it('shows the domain error for a date off the pickup weekday (S37, R4c)', function () {
    pickupOnSaturdays();
    $friday = upcoming(5);

    $this->actingAs(accountWith(Role::Manager))
        ->from('/manage/cycles')
        ->post('/manage/cycles', ['pickup_date' => $friday->toDateString()])
        ->assertRedirect('/manage/cycles')
        ->assertSessionHasErrors('domain');

    expect(DB::table('cycles')->count())->toBe(0);
});

it('shows the domain error when the date already has a cycle (R4)', function () {
    pickupOnSaturdays();
    $manager = accountWith(Role::Manager);
    $date = upcoming()->toDateString();
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => $date]);

    $this->actingAs($manager)
        ->from('/manage/cycles')
        ->post('/manage/cycles', ['pickup_date' => $date])
        ->assertSessionHasErrors('domain');

    expect(DB::table('cycles')->count())->toBe(1);
});

it('validates the form before the use case', function () {
    $this->actingAs(accountWith(Role::Manager))
        ->post('/manage/cycles', ['pickup_date' => '', 'producer_ids' => 'not-a-list'])
        ->assertSessionHasErrors(['pickup_date', 'producer_ids']);
});

it('makes a producer participate in an existing cycle (R4a, S51)', function () {
    pickupOnSaturdays();
    $manager = accountWith(Role::Manager);
    $baker = cyclesBaker();
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()]);
    $cycleId = DB::table('cycles')->value('id');

    $this->actingAs($manager)->post("/manage/cycles/{$cycleId}/producers/{$baker->id}")
        ->assertRedirect();

    expect(DB::table('cycle_producers')->where('cycle_id', $cycleId)->where('producer_id', $baker->id)->exists())->toBeTrue();
});

it('records the chosen products when a producer is added to a cycle (R4a, S51)', function () {
    pickupOnSaturdays();
    $manager = accountWith(Role::Manager);
    $baker = cyclesBaker();
    $bread = cycleChoice($baker, 'Bread');
    $roll = cycleChoice($baker, 'Roll');
    $cake = cycleChoice($baker, 'Cake', active: false);
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()]);
    $cycleId = DB::table('cycles')->value('id');

    $this->actingAs($manager)->post("/manage/cycles/{$cycleId}/producers/{$baker->id}", [
        'included_product_ids' => [$cake], 'excluded_product_ids' => [$roll],
    ])->assertRedirect()->assertSessionHasNoErrors();

    expect(DB::table('cycle_producer_offers')->where('cycle_id', $cycleId)->pluck('product_id')->all())
        ->toEqualCanonicalizing([$bread, $cake]);
    $this->actingAs(accountWith(Role::Member))->get("/cycles/{$cycleId}/order")->assertInertia(fn (Assert $page) => $page
        ->has('order.producers.0.products', 2));
});

it('prepares the added producer from the latest other cycle only when the page asks for it (R4a, S96)', function () {
    $this->app->instance(Clock::class, new FrozenClock('2026-10-22 10:00'));
    pickupOnSaturdays();
    $baker = cyclesBaker();
    $bread = cycleChoice($baker, 'Bread');
    $roll = cycleChoice($baker, 'Roll');
    $manager = accountWith(Role::Manager);
    $this->actingAs($manager)->post('/manage/cycles', [
        'pickup_date' => '2026-10-24', 'producer_ids' => [$baker->id], 'excluded_product_ids' => [$roll],
    ]);
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => '2026-10-31']);
    $older = DB::table('cycles')->where('pickup_date', '2026-10-24')->value('id');
    $newer = DB::table('cycles')->where('pickup_date', '2026-10-31')->value('id');
    $cake = cycleChoice($baker, 'Cake');
    $query = ['participant_cycle' => $newer, 'participant_producer' => $baker->id];

    $this->actingAs($manager)->get('/manage/cycles')->assertInertia(fn (Assert $page) => $page->missing('participant'));
    $this->actingAs($manager)->get('/manage/cycles?'.http_build_query($query))->assertInertia(fn (Assert $page) => $page
        ->reloadOnly('participant', fn (Assert $reload) => $reload
            ->has('participant', 3)
            ->where('participant.0', ['id' => $bread, 'name' => 'Bread', 'unit' => 'piece', 'active' => true, 'selected' => true, 'new' => false])
            ->where('participant.1.id', $cake)
            ->where('participant.1.selected', false)
            ->where('participant.1.new', true)
            ->where('participant.2.id', $roll)
            ->where('participant.2.selected', false)
            ->where('participant.2.new', true)));

    // The cycle being added to is never its own reference.
    $this->actingAs($manager)->get('/manage/cycles?'.http_build_query(['participant_cycle' => $older, 'participant_producer' => $baker->id]))
        ->assertInertia(fn (Assert $page) => $page->reloadOnly('participant', fn (Assert $reload) => $reload
            ->has('participant', 3)
            ->where('participant.0.new', false)
            ->where('participant.1.new', false)
            ->where('participant.2.new', false)));
});

it('refuses to prepare a participant for an unknown or invalid producer (R4a)', function (string $producer) {
    $cycle = (string) fake()->uuid();
    DB::table('cycles')->insert(['id' => $cycle, 'pickup_date' => upcoming()->toDateString()]);

    $manager = accountWith(Role::Manager);
    $version = $this->actingAs($manager)->get('/manage/cycles')->viewData('page')['version'];

    $this->actingAs($manager)
        ->get('/manage/cycles?'.http_build_query(['participant_cycle' => $cycle, 'participant_producer' => $producer]), [
            'X-Inertia' => 'true', 'X-Inertia-Partial-Component' => 'Manage/Cycles/Index',
            'X-Inertia-Partial-Data' => 'participant', 'X-Inertia-Version' => $version,
        ])->assertNotFound();
})->with(['not a uuid' => 'nope', 'unknown' => '00000000-0000-7000-8000-000000000001']);

it('starts the added producer with no history when its cycle is the only one (R4a)', function () {
    pickupOnSaturdays();
    $manager = accountWith(Role::Manager);
    $baker = cyclesBaker();
    cycleChoice($baker, 'Bread');
    cycleChoice($baker, 'Roll');
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()]);
    $query = ['participant_cycle' => DB::table('cycles')->value('id'), 'participant_producer' => $baker->id];

    $this->actingAs($manager)->get('/manage/cycles?'.http_build_query($query))->assertInertia(fn (Assert $page) => $page
        ->reloadOnly('participant', fn (Assert $reload) => $reload
            ->has('participant', 2)
            ->where('participant.0.new', false)
            ->where('participant.1.new', false)));
});

it('adds nothing when the added producer has an invalid product (R4a, S95)', function (string $choice) {
    pickupOnSaturdays();
    $manager = accountWith(Role::Manager);
    $baker = cyclesBaker();
    cycleChoice($baker, 'Bread');
    $invalid = match ($choice) {
        'stock' => cycleChoice($baker, 'Stock', active: false, stock: true),
        'other' => cycleChoice(cyclesBaker(['name' => 'Other']), 'Cake', active: false),
        'inactive excluded' => cycleChoice($baker, 'Cake', active: false),
        'missing' => fake()->uuid(),
    };
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()]);
    $cycleId = DB::table('cycles')->value('id');

    $this->actingAs($manager)->from('/manage/cycles')->post("/manage/cycles/{$cycleId}/producers/{$baker->id}", ['excluded_product_ids' => [$invalid]])
        ->assertSessionHasErrors(['domain' => __('errors.InvalidCycleProductSelection')]);

    $this->assertDatabaseCount('cycle_producers', 0);
    $this->assertDatabaseCount('cycle_producer_offers', 0);
    $this->assertDatabaseCount('product_unavailabilities', 0);
})->with(['stock', 'other', 'inactive excluded', 'missing']);

it('requires lists of distinct product ids for an added producer (S95)', function () {
    pickupOnSaturdays();
    $manager = accountWith(Role::Manager);
    $baker = cyclesBaker();
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()]);
    $cycleId = DB::table('cycles')->value('id');
    $id = fake()->uuid();

    $this->actingAs($manager)->post("/manage/cycles/{$cycleId}/producers/{$baker->id}", [
        'included_product_ids' => ['not-an-id'], 'excluded_product_ids' => [$id, $id],
    ])->assertSessionHasErrors(['included_product_ids.0', 'excluded_product_ids.1']);
    $this->assertDatabaseCount('cycle_producers', 0);
});

it('answers with the domain error when the cycle is unknown', function () {
    $baker = cyclesBaker();

    $this->actingAs(accountWith(Role::Manager))
        ->from('/manage/cycles')
        ->post('/manage/cycles/'.fake()->uuid()."/producers/{$baker->id}")
        ->assertSessionHasErrors('domain');
});

it('opens a cycle with a permanent weekday, which becomes the cooperative\'s (R4c)', function () {
    $friday = upcoming(5);

    $this->actingAs(accountWith(Role::Manager))
        ->post('/manage/cycles', ['pickup_date' => $friday->toDateString(), 'pickup_weekday' => 5, 'permanent' => '1'])
        ->assertRedirect('/manage/cycles');

    expect(DB::table('cycles')->count())->toBe(1)
        ->and(DB::table('cooperative_settings')->value('pickup_weekday'))->toBe(5);
});

it('opens a cycle with a provisional weekday and leaves the cooperative without one (R4c)', function () {
    $friday = upcoming(5);

    $this->actingAs(accountWith(Role::Manager))
        ->post('/manage/cycles', ['pickup_date' => $friday->toDateString(), 'pickup_weekday' => 5, 'permanent' => '0'])
        ->assertRedirect('/manage/cycles');

    expect(DB::table('cycles')->count())->toBe(1)
        ->and(DB::table('cooperative_settings')->value('pickup_weekday'))->toBeNull();
});

it('asks for the weekday when the cooperative has none (R4c)', function () {
    $manager = accountWith(Role::Manager);

    $this->actingAs($manager)->get('/manage/cycles')
        ->assertInertia(fn (Assert $page) => $page->where('pickupWeekday', null));

    $this->actingAs($manager)
        ->from('/manage/cycles')
        ->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()])
        ->assertRedirect('/manage/cycles')
        ->assertSessionHasErrors('domain');

    expect(DB::table('cycles')->count())->toBe(0);
});

it('requires the permanent or provisional choice when a weekday is given (R4c)', function () {
    $this->actingAs(accountWith(Role::Manager))
        ->post('/manage/cycles', ['pickup_date' => upcoming(5)->toDateString(), 'pickup_weekday' => 5])
        ->assertSessionHasErrors('permanent');

    expect(DB::table('cycles')->count())->toBe(0);
});

it('refuses a weekday given when the cooperative already has one (R4c)', function () {
    pickupOnSaturdays();

    $this->actingAs(accountWith(Role::Manager))
        ->from('/manage/cycles')
        ->post('/manage/cycles', ['pickup_date' => upcoming(5)->toDateString(), 'pickup_weekday' => 5, 'permanent' => '1'])
        ->assertSessionHasErrors('domain');

    expect(DB::table('cycles')->count())->toBe(0)
        ->and(DB::table('cooperative_settings')->value('pickup_weekday'))->toBe(6);
});

function openCycleWithBaker(): array
{
    pickupOnSaturdays();
    $baker = cyclesBaker();
    $date = upcoming();
    test()->actingAs(accountWith(Role::Manager))
        ->post('/manage/cycles', ['pickup_date' => $date->toDateString(), 'producer_ids' => [$baker->id]]);

    return [DB::table('cycles')->value('id'), $baker, $date];
}

it('keeps the cutoff routes to managers (R6)', function (string $method, string $suffix) {
    [$cycleId, $baker] = openCycleWithBaker();
    $uri = "/manage/cycles/{$cycleId}/producers/{$baker->id}/cutoff{$suffix}";

    auth()->logout();
    $this->{$method}($uri)->assertRedirect(route('login'));
    $this->actingAs(accountWith(Role::Member, Role::Producer))->{$method}($uri)->assertForbidden();
})->with([
    ['put', ''],
    ['post', '/close'],
    ['delete', ''],
]);

it('moves a producer\'s cutoff and shows whether it is open (R6, R6a, S6)', function () {
    [$cycleId, $baker, $date] = openCycleWithBaker();
    $manager = accountWith(Role::Manager);
    $moved = $date->subDays(2)->setTime(12, 0);

    $this->actingAs($manager)
        ->put("/manage/cycles/{$cycleId}/producers/{$baker->id}/cutoff", ['cutoff' => $moved->format('Y-m-d\TH:i')])
        ->assertRedirect();

    $this->actingAs($manager)->get('/manage/cycles')
        ->assertInertia(fn (Assert $page) => $page
            ->where('cycles.0.participants.0.cutoff', $moved->format('c'))
            ->where('cycles.0.participants.0.open', true));
});

it('shows the domain error for a cutoff outside the allowed window (R6, S6)', function () {
    [$cycleId, $baker, $date] = openCycleWithBaker();

    $this->actingAs(accountWith(Role::Manager))
        ->from('/manage/cycles')
        ->put("/manage/cycles/{$cycleId}/producers/{$baker->id}/cutoff", ['cutoff' => $date->setTime(8, 0)->format('Y-m-d\TH:i')])
        ->assertRedirect('/manage/cycles')
        ->assertSessionHasErrors('domain');
});

it('validates that a cutoff is given (R6)', function () {
    [$cycleId, $baker] = openCycleWithBaker();

    $this->actingAs(accountWith(Role::Manager))
        ->put("/manage/cycles/{$cycleId}/producers/{$baker->id}/cutoff", ['cutoff' => ''])
        ->assertSessionHasErrors('cutoff');
});

it('closes a producer now (R6, S35)', function () {
    [$cycleId, $baker] = openCycleWithBaker();
    $manager = accountWith(Role::Manager);

    $this->actingAs($manager)->post("/manage/cycles/{$cycleId}/producers/{$baker->id}/cutoff/close")->assertRedirect();

    $this->actingAs($manager)->get('/manage/cycles')
        ->assertInertia(fn (Assert $page) => $page->where('cycles.0.participants.0.open', false));
});

it('clears a producer\'s cutoff (R6, S35)', function () {
    [$cycleId, $baker] = openCycleWithBaker();
    $manager = accountWith(Role::Manager);

    $this->actingAs($manager)->delete("/manage/cycles/{$cycleId}/producers/{$baker->id}/cutoff")->assertRedirect();

    $this->actingAs($manager)->get('/manage/cycles')
        ->assertInertia(fn (Assert $page) => $page
            ->where('cycles.0.participants.0.cutoff', null)
            ->where('cycles.0.participants.0.open', true));
});

it('answers with the domain error when the producer is not in the cycle (R6)', function () {
    [$cycleId] = openCycleWithBaker();
    $other = cyclesBaker(['name' => 'Other']);

    $this->actingAs(accountWith(Role::Manager))
        ->from('/manage/cycles')
        ->delete("/manage/cycles/{$cycleId}/producers/{$other->id}/cutoff")
        ->assertSessionHasErrors('domain');
});

it('keeps the cancel route to managers (R4b)', function () {
    [$cycleId] = openCycleWithBaker();

    auth()->logout();
    $this->post("/manage/cycles/{$cycleId}/cancel")->assertRedirect(route('login'));
    $this->actingAs(accountWith(Role::Member, Role::Producer))->post("/manage/cycles/{$cycleId}/cancel")->assertForbidden();
});

it('cancels a cycle, retains its orders as cancelled and shows it as cancelled (R4b, S37)', function () {
    [$cycleId] = openCycleWithBaker();
    $manager = accountWith(Role::Manager);

    $this->actingAs($manager)->post("/manage/cycles/{$cycleId}/cancel")->assertRedirect();

    expect(DB::table('cycles')->where('id', $cycleId)->value('cancelled_at'))->not->toBeNull();
    $this->actingAs($manager)->get('/manage/cycles')
        ->assertInertia(fn (Assert $page) => $page->where('cycles.0.cancelled', true));
});

it('answers with the domain error when the cycle is already cancelled (R4b)', function () {
    [$cycleId] = openCycleWithBaker();
    $manager = accountWith(Role::Manager);
    $this->actingAs($manager)->post("/manage/cycles/{$cycleId}/cancel");

    $this->actingAs($manager)
        ->from('/manage/cycles')
        ->post("/manage/cycles/{$cycleId}/cancel")
        ->assertRedirect('/manage/cycles')
        ->assertSessionHasErrors('domain');
});

it('refuses to add a producer to a settled cycle and shows the domain error (R4a, S51)', function () {
    pickupOnSaturdays();
    $manager = accountWith(Role::Manager);
    $baker = cyclesBaker();
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()]);
    $cycleId = DB::table('cycles')->value('id');
    DB::table('cycles')->where('id', $cycleId)->update(['settled_at' => now()]);

    $this->actingAs($manager)->from('/manage/cycles')->post("/manage/cycles/{$cycleId}/producers/{$baker->id}", ['excluded_product_ids' => [cycleChoice($baker, 'Bread')]])
        ->assertSessionHasErrors(['domain' => __('errors.CycleSettled')]);

    expect(DB::table('cycle_producers')->where('cycle_id', $cycleId)->exists())->toBeFalse()
        ->and(DB::table('cycle_producer_offers')->exists())->toBeFalse();
});

it('refuses to make a stopped producer participate again in a settled cycle (R4a, S51)', function () {
    pickupOnSaturdays();
    $manager = accountWith(Role::Manager);
    $baker = cyclesBaker();
    $this->actingAs($manager)->post('/manage/cycles', ['pickup_date' => upcoming()->toDateString()]);
    $cycleId = DB::table('cycles')->value('id');
    $this->actingAs($manager)->post("/manage/cycles/{$cycleId}/producers/{$baker->id}");
    $this->actingAs($manager)->delete("/manage/cycles/{$cycleId}/producers/{$baker->id}");
    DB::table('cycles')->where('id', $cycleId)->update(['settled_at' => now()]);

    $this->actingAs($manager)->from('/manage/cycles')->put("/manage/cycles/{$cycleId}/producers/{$baker->id}")
        ->assertSessionHasErrors(['domain' => __('errors.CycleSettled')]);

    expect(DB::table('cycle_producers')->where('cycle_id', $cycleId)->value('participating'))->toBeFalse();
});
