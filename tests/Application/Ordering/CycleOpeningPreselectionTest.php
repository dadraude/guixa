<?php

use Illuminate\Auth\Access\AuthorizationException;
use Tests\Support\Ordering\OrderingWorld;

const DAIRY = '00000000-0000-7000-8000-0000000000b3';

beforeEach(function () {
    $this->world = new OrderingWorld;
    $this->baker = OrderingWorld::BAKER;
    $this->grower = OrderingWorld::GROWER;
    $this->producers = [$this->baker => 'Baker', $this->grower => 'Grower', DAIRY => 'Dairy'];
    $this->prepare = fn (?int $weekday = 6, ?string $suggested = '2026-10-24') => ($this->world->prepareCycleOpening)(
        $this->world->manager, $this->producers, $weekday, $suggested,
    );
    $this->producer = fn (string $id) => collect(($this->prepare)()->producers)->firstWhere('id', $id);
    $this->selection = fn (array $producer) => array_map(
        fn (array $product) => [$product['name'], $product['selected'], $product['active'], $product['new']],
        $producer['products'],
    );
});

it('starts from the reference cycle: participants preselected, choices kept despite later changes (R4a, S96)', function () {
    $catalog = $this->world->catalog;
    $breadA = $catalog->offer($this->baker, 'Bread A', 'loaf', 300, false);
    $apple = $catalog->offer($this->grower, 'Apple', 'kg', 200, true);
    $breadC = $catalog->offer($this->baker, 'Bread C', 'loaf', 330, false);
    $catalog->offer(DAIRY, 'Milk', 'l', 100, false);
    $cycle = ($this->world->openCycle)($this->world->manager, '2026-11-07', [$this->baker, $this->grower], excludedProductIds: [$apple]);
    ($this->world->setProductAvailability)($this->world->manager, $cycle, $breadA, false);
    ($this->world->setProductAvailability)($this->world->manager, $cycle, $breadC, false); // Still active: chosen stays chosen despite R3c.
    $catalog->offer($this->baker, 'Bread B', 'loaf', 350, false);
    $catalog->deactivate($breadA);

    $opening = ($this->prepare)();

    expect($opening->referenceCycleId)->toBe($cycle)
        ->and($opening->suggestedPickupDate)->toBe('2026-10-24')
        ->and($opening->weekday)->toBe(6)
        ->and(array_column($opening->producers, 'preselected', 'name'))->toBe(['Baker' => true, 'Dairy' => false, 'Grower' => true])
        ->and(($this->selection)(($this->producer)($this->baker)))->toBe([['Bread A', false, false, false], ['Bread B', false, true, true], ['Bread C', true, true, false]])
        ->and(($this->selection)(($this->producer)($this->grower)))->toBe([['Apple', false, true, true]])
        ->and(($this->selection)(($this->producer)(DAIRY)))->toBe([['Milk', true, true, false]]);
});

it('uses the latest not cancelled cycle even when later-dated, keeps a stopped participant, drops a no longer weekly product (R4a, S96)', function () {
    $catalog = $this->world->catalog;
    $catalog->offer($this->baker, 'Bread', 'loaf', 300, false);
    $roll = $catalog->offer($this->baker, 'Roll', 'unit', 100, false);
    $catalog->offer($this->grower, 'Apple', 'kg', 200, true);
    $stock = $catalog->offerStock($this->baker, 'Flour', 'kg', 90);
    ($this->world->openCycle)($this->world->manager, '2026-10-31', [$this->baker]);
    $reference = ($this->world->openCycle)($this->world->manager, '2026-12-05', [$this->baker, $this->grower], excludedProductIds: [$roll]);
    $cancelled = ($this->world->openCycle)($this->world->manager, '2026-12-12', [$this->baker]);
    ($this->world->cancelCycle)($this->world->manager, $cancelled);
    ($this->world->stopParticipating)($this->world->manager, $reference, $this->grower);
    $this->world->offers->choose($reference, [$stock]); // Chosen once, no longer a weekly product.

    $opening = ($this->prepare)();

    expect($opening->referenceCycleId)->toBe($reference)
        ->and(array_column($opening->producers, 'preselected', 'name'))->toBe(['Baker' => true, 'Dairy' => false, 'Grower' => true])
        ->and(($this->selection)(($this->producer)($this->baker)))->toBe([['Bread', true, true, false], ['Roll', false, true, true]])
        ->and(array_column(($this->producer)($this->baker)['products'], 'id'))->not->toContain($stock);
});

it('preselects nothing and selects every active weekly product without a reference cycle (R4a)', function () {
    $catalog = $this->world->catalog;
    $catalog->offer($this->baker, 'Bread', 'loaf', 300, false);
    $inactive = $catalog->offer($this->baker, 'Cake', 'piece', 450, false);
    $catalog->deactivate($inactive);
    $cancelled = ($this->world->openCycle)($this->world->manager, '2026-11-07', [$this->baker]);
    ($this->world->cancelCycle)($this->world->manager, $cancelled);

    $opening = ($this->prepare)(null, null);

    expect($opening->referenceCycleId)->toBeNull()
        ->and($opening->weekday)->toBeNull()
        ->and($opening->suggestedPickupDate)->toBeNull()
        ->and(array_unique(array_column($opening->producers, 'preselected')))->toBe([false])
        ->and(($this->selection)(($this->producer)($this->baker)))->toBe([['Bread', true, true, false], ['Cake', false, false, false]]);
});

it('keeps the opening manager-only (R4a)', function () {
    expect(fn () => ($this->world->prepareCycleOpening)($this->world->member(), $this->producers, 6, null))->toThrow(AuthorizationException::class)
        ->and(fn () => ($this->world->prepareParticipant)($this->world->member(), 'any', $this->baker))->toThrow(AuthorizationException::class);
});

it('never takes the cycle itself as the reference of a producer being added (R4a)', function () {
    $catalog = $this->world->catalog;
    $bread = $catalog->offer($this->baker, 'Bread', 'loaf', 300, false);
    $roll = $catalog->offer($this->baker, 'Roll', 'unit', 100, false);
    $apple = $catalog->offer($this->grower, 'Apple', 'kg', 200, true);
    ($this->world->openCycle)($this->world->manager, '2026-11-07', [$this->baker], excludedProductIds: [$roll]);
    $current = ($this->world->openCycle)($this->world->manager, '2026-11-14', [$this->grower], excludedProductIds: [$apple]);
    $summary = fn (array $products) => array_map(fn (array $product) => [$product['id'], $product['selected'], $product['new']], $products);

    // The latest cycle is the one being added to, so the earlier one is the reference.
    expect($summary(($this->world->prepareParticipant)($this->world->manager, $current, $this->baker)))
        ->toBe([[$bread, true, false], [$roll, false, true]])
        ->and(($this->world->prepareParticipant)($this->world->manager, $current, $this->grower)[0]['selected'])->toBeTrue()
        ->and(($this->world->prepareCycleOpening)($this->world->manager, $this->producers, 6, null)->referenceCycleId)->toBe($current);
});

it('orders producers and products by name ignoring case, then by id (R4a)', function () {
    $catalog = $this->world->catalog;
    $first = $catalog->offer($this->baker, 'Bread', 'loaf', 300, false);
    $second = $catalog->offer($this->baker, 'Bread', 'loaf', 320, false);
    $lower = $catalog->offer($this->baker, 'apple pie', 'piece', 400, false);
    $catalog->deactivate($first); // The fake lists inactive products last, so only the id tie-break puts $first before $second.
    $other = '00000000-0000-7000-8000-0000000000a0';
    $producers = [$this->baker => 'Bakery', $other => 'Bakery', DAIRY => 'ecoHorta', $this->grower => 'Forn'];

    $opening = ($this->world->prepareCycleOpening)($this->world->manager, $producers, 6, null);

    expect(array_column($opening->producers, 'id'))->toBe([$other, $this->baker, DAIRY, $this->grower])
        ->and(array_column($opening->producers[1]['products'], 'id'))->toBe([$lower, $first, $second]);
});
