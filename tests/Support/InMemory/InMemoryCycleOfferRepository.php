<?php

namespace Tests\Support\InMemory;

use Guixa\Ordering\Domain\CycleOfferRepository;

final class InMemoryCycleOfferRepository implements CycleOfferRepository
{
    /** @var array<string, array<string, true>> chosen product ids by cycle id */
    private array $chosen = [];

    public function choose(string $cycleId, array $productIds): void
    {
        foreach ($productIds as $productId) {
            $this->chosen[$cycleId][$productId] = true;
        }
    }

    public function chosenIn(string $cycleId): array
    {
        $ids = array_keys($this->chosen[$cycleId] ?? []);
        sort($ids);

        return $ids;
    }
}
