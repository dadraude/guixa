<?php

use Guixa\Ordering\Application\SuggestPickupDate;
use Guixa\Ordering\Domain\Error\InvalidCycleProductSelection;
use Guixa\Ordering\Domain\Error\ProducerOrderSent;
use Guixa\Ordering\Domain\Error\ProductNotOrderable;
use Guixa\Shared\Application\Actor;
use Illuminate\Auth\Access\AuthorizationException;
use Tests\Support\Ordering\OrderingWorld;

beforeEach(function () {
    $this->world = new OrderingWorld;
    $this->baker = OrderingWorld::BAKER;
    $this->bread = $this->world->catalog->offer($this->baker, 'Bread', 'loaf', 300, false);
    $this->roll = $this->world->catalog->offer($this->baker, 'Roll', 'unit', 100, false);
    $this->cake = $this->world->catalog->offer($this->baker, 'Cake', 'piece', 450, false);
    $this->world->catalog->deactivate($this->cake);
    $this->open = fn () => ($this->world->openCycle)(
        $this->world->manager, '2026-11-07', [$this->baker],
        includedProductIds: [$this->cake], excludedProductIds: [$this->roll],
    );
    $this->order = fn (string $cycle) => ($this->world->getHouseholdOrder)($this->world->member(), $cycle);
});

it('suggests the next free local pickup, skipping today and occupied dates but allowing cancelled dates (R4, S94)', function () {
    $world = $this->world;
    $suggest = new SuggestPickupDate($world->clock);
    $manager = $world->manager;
    expect($suggest($manager, null, []))->toBeNull()
        ->and($suggest($manager, 6, []))->toBe('2026-10-24')
        ->and(fn () => $suggest($world->member(), 6, []))->toThrow(AuthorizationException::class);

    $first = ($world->openCycle)($manager, '2026-10-24', []);
    ($world->openCycle)($manager, '2026-10-31', []);
    expect($suggest($manager, 6, ($world->listCycles)($manager)))->toBe('2026-11-07');
    ($world->cancelCycle)($manager, $first);
    expect($suggest($manager, 6, ($world->listCycles)($manager)))->toBe('2026-10-24');

    $world->clock->travelTo('2026-10-23T22:30:00Z'); // Already Saturday locally.
    expect($suggest($manager, 6, []))->toBe('2026-10-31');
});

it('opens with cycle-only changes and leaves the catalogue and other pickups untouched (R3, R4a, S94)', function () {
    $world = $this->world;
    $cycle = ($this->open)();
    $other = ($world->openCycle)($world->manager, '2026-11-14', [$this->baker]);

    expect(array_column(($this->order)($cycle)->producers[0]->products, 'id'))->toBe([$this->bread, $this->cake])
        ->and(array_column(($this->order)($other)->producers[0]->products, 'id'))->toBe([$this->bread, $this->roll])
        ->and($world->catalog->orderable($this->cake))->toBeNull()
        ->and(fn () => ($world->setOrderLine)($world->member(), $other, $this->cake, '1'))->toThrow(ProductNotOrderable::class)
        ->and(fn () => ($world->setOrderLine)($world->member(), $cycle, $this->roll, '1'))->toThrow(ProductNotOrderable::class);

    ($world->setOrderLine)($world->member(), $cycle, $this->cake, '2');
    $line = ($this->order)($cycle)->lines[0];
    expect($line->notDelivered)->toBeFalse()->and($line->unitPriceCents)->toBe(450);
});

it('records the chosen products of each participant, none for a participant opened without products (R3c, R4a, S94)', function () {
    $world = $this->world;
    $apple = $world->catalog->offer(OrderingWorld::GROWER, 'Apple', 'kg', 200, true);
    $cycle = ($this->open)();
    $other = ($world->openCycle)($world->manager, '2026-11-14', [$this->baker]);
    $none = ($world->openCycle)($world->manager, '2026-11-21', [OrderingWorld::GROWER], excludedProductIds: [$apple]);

    expect($world->offers->chosenIn($cycle))->toEqualCanonicalizing([$this->bread, $this->cake])
        ->and($world->offers->chosenIn($other))->toEqualCanonicalizing([$this->bread, $this->roll])
        ->and($world->offers->chosenIn($none))->toBe([])
        ->and(collect(($world->listCycles)($world->manager))->firstWhere('id', $none)->participants)->toHaveCount(1);
});

it('honours later availability changes on the included product through delivery and the sent snapshot (R3b, R3c, S94)', function () {
    $world = $this->world;
    $cycle = ($this->open)();
    $producer = Actor::producer('baker', $this->baker);
    $availability = fn () => ($world->getProducerCycleAvailability)($world->manager, $cycle, $this->baker)->products;
    $products = fn () => ($world->getProducerCycleSummary)($producer, $cycle)->products;

    expect(array_column($availability(), 'available', 'name'))->toBe(['Bread' => true, 'Cake' => true, 'Roll' => false])
        ->and(array_column($products(), 'available', 'name'))->toBe(['Bread' => true, 'Cake' => true, 'Roll' => false]);

    ($world->setOrderLine)($world->member(), $cycle, $this->cake, '2');
    ($world->setProductAvailability)($producer, $cycle, $this->cake, false);
    expect(($this->order)($cycle)->lines[0]->notDelivered)->toBeTrue()
        ->and(array_column(($this->order)($cycle)->producers[0]->products, 'id'))->toBe([$this->bread])
        ->and(fn () => ($world->setOrderLine)($world->member(), $cycle, $this->cake, '3'))->toThrow(ProductNotOrderable::class);

    ($world->setProductAvailability)($world->manager, $cycle, $this->cake, true);
    ($world->setProductAvailability)($producer, $cycle, $this->roll, true);
    expect(($this->order)($cycle)->lines[0]->notDelivered)->toBeFalse()
        ->and(array_column(($this->order)($cycle)->producers[0]->products, 'id'))->toContain($this->roll);

    ($world->closeProducerNow)($world->manager, $cycle, $this->baker);
    ($world->sendEmptyProducerOrders)();
    expect(($world->listCycles)($world->manager)[0]->participants[0]->canSendManually)->toBeTrue();
    ($world->sendProducerOrder)($world->manager, $cycle, $this->baker);

    expect(array_column($products(), 'quantity', 'name'))->toBe(['Cake' => '2.000'])
        ->and($world->notifier->notified[0]['totals'][0]['name'])->toBe('Cake')
        ->and(($this->order)($cycle)->lines[0]->notDelivered)->toBeFalse()
        ->and(fn () => ($world->setProductAvailability)($producer, $cycle, $this->cake, false))->toThrow(ProducerOrderSent::class);
});

it('can remove every weekly product from one participant without removing the producer or another offer (R4a)', function () {
    $world = $this->world;
    $apple = $world->catalog->offer(OrderingWorld::GROWER, 'Apple', 'kg', 200, true);
    $cycle = ($world->openCycle)(
        $world->manager, '2026-11-07', [$this->baker, OrderingWorld::GROWER],
        excludedProductIds: [$this->roll, $this->bread],
    );
    $producers = ($this->order)($cycle)->producers;

    expect($producers)->toHaveCount(2)->and($producers[0]->products)->toBe([])
        ->and($producers[1]->products[0]->id)->toBe($apple);
});

it('rejects invalid exceptions before saving the cycle or permanent weekday (R4a, R4c, S95)', function (string $invalid) {
    $world = new OrderingWorld(pickupWeekday: null);
    $bread = $world->catalog->offer($this->baker, 'Bread', 'loaf', 300, false);
    $stock = $world->catalog->offerStock($this->baker, 'Flour', 'bag', 200);
    $apple = $world->catalog->offer(OrderingWorld::GROWER, 'Apple', 'kg', 200, true);
    $cake = $world->catalog->offer($this->baker, 'Cake', 'piece', 450, false);
    $world->catalog->deactivate($cake);
    [$include, $exclude] = match ($invalid) {
        'stock included' => [[$stock], [$bread]],
        'stock excluded' => [[$cake], [$stock]],
        'unknown' => [[$cake], ['unknown']],
        'other producer' => [[$cake], [$apple]],
        'now active' => [[$bread], []],
        'now inactive' => [[], [$cake]],
        'both' => [[$cake], [$cake]],
    };

    expect(fn () => ($world->openCycle)($world->manager, '2026-11-07', [$this->baker], 6, true, $include, $exclude))
        ->toThrow(InvalidCycleProductSelection::class);
    expect(($world->listCycles)($world->manager))->toBeEmpty()
        ->and(($world->getPickupWeekday)($world->manager))->toBeNull()
        ->and($world->offers->chosenIn('anything'))->toBe([]);
})->with(['stock included', 'stock excluded', 'unknown', 'other producer', 'now active', 'now inactive', 'both']);
