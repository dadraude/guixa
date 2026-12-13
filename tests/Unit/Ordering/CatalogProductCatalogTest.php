<?php

use Guixa\Catalog\Application\LockWeeklyProduct;
use Guixa\Ordering\Infrastructure\Catalog\CatalogProductCatalog;
use Tests\Support\Catalog\CatalogWorld;
use Tests\TestCase;

// The catalogue use cases in this fixture authorize through Laravel's Gate.
pest()->extend(TestCase::class);

beforeEach(function () {
    $this->world = new CatalogWorld;
    $this->catalog = new CatalogProductCatalog(
        $this->world->getOrderableProduct,
        $this->world->listOrderableProducts,
        $this->world->listProducerProductsForReception,
        new LockWeeklyProduct($this->world->products),
    );
    $this->producerId = ($this->world->createProducer)($this->world->manager, 'Baker', 3, '20:00');
    $this->producer = $this->world->producerActor($this->producerId);
    $this->add = fn (string $name, int $cents = 350, bool $variable = false, ?string $containers = null) => ($this->world->createProduct)(
        $this->producer, $this->producerId, $name, 'loaf', $cents, $variable, $containers,
    );
});

it('hands Ordering the product with the fields a line snapshots (R3, R10)', function () {
    $id = ($this->add)('Loaf', 350, true, '2');

    $product = $this->catalog->orderable($id);

    expect($product->id)->toBe($id)
        ->and($product->producerId)->toBe($this->producerId)
        ->and($product->name)->toBe('Loaf')
        ->and($product->unit)->toBe('loaf')
        ->and($product->price->cents)->toBe(350)
        ->and($product->variable)->toBeTrue()
        ->and($product->containersPerUnit->toString())->toBe('2.000');
});

it('has no containers when the product comes without (R1)', function () {
    expect($this->catalog->orderable(($this->add)('Loaf'))->containersPerUnit)->toBeNull();
});

it('checks a cycle exception against the activation of the locked weekly product (R4a)', function () {
    $id = ($this->add)('Loaf');
    expect($this->catalog->lockWeekly($id, expectedActive: true)?->id)->toBe($id)
        ->and($this->catalog->lockWeekly($id, expectedActive: false))->toBeNull();

    ($this->world->deactivateProduct)($this->producer, $id);
    expect($this->catalog->lockWeekly($id, expectedActive: true))->toBeNull()
        ->and($this->catalog->lockWeekly($id, expectedActive: false)?->id)->toBe($id)
        ->and($this->catalog->lockWeekly($id)?->id)->toBe($id);
});

it('gives nothing for an unknown or deactivated product (R3)', function () {
    $id = ($this->add)('Loaf');
    ($this->world->deactivateProduct)($this->producer, $id);

    expect($this->catalog->orderable($id))->toBeNull()
        ->and($this->catalog->orderable($this->world->products->nextId()))->toBeNull();
});

it('lists a producer\'s orderable products by name and nothing for an unknown producer (R3)', function () {
    ($this->add)('Roll');
    ($this->add)('Loaf');
    ($this->world->deactivateProduct)($this->producer, ($this->add)('Old'));

    expect(array_map(fn ($product) => $product->name, $this->catalog->orderableOf($this->producerId)))->toBe(['Loaf', 'Roll'])
        ->and($this->catalog->orderableOf($this->world->products->nextId()))->toBe([]);
});

it('lists every product of a producer for the reception, deactivated ones included (R14, R16)', function () {
    $loaf = ($this->add)('Loaf', 350, true, '2');
    ($this->add)('Roll');
    ($this->world->deactivateProduct)($this->producer, $loaf);

    expect(array_map(fn ($product) => $product->name, $this->catalog->allOf($this->producerId)))->toBe(['Loaf', 'Roll'])
        ->and($this->catalog->allOf($this->world->products->nextId()))->toBe([]);
});
