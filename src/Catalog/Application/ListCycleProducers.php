<?php

namespace Guixa\Catalog\Application;

use Guixa\Catalog\Domain\ProductRepository;
use Guixa\Shared\Application\Actor;
use Illuminate\Support\Facades\Gate;

final class ListCycleProducers
{
    public function __construct(
        private readonly ListActiveProducers $producers,
        private readonly ProductRepository $products,
    ) {}

    /** @return list<CycleProducerData> */
    public function __invoke(Actor $actor): array
    {
        Gate::forUser($actor)->authorize('manage');
        $producers = ($this->producers)($actor);
        $choices = [];

        foreach ($this->products->weeklyForProducers(array_column($producers, 'id')) as $product) {
            $choices[$product->producerId][] = [
                'id' => $product->id,
                'name' => $product->name(),
                'unit' => $product->unit(),
                'active' => $product->isActive(),
            ];
        }

        return array_map(
            fn (ProducerData $producer) => new CycleProducerData($producer->id, $producer->name, $choices[$producer->id] ?? []),
            $producers,
        );
    }
}
