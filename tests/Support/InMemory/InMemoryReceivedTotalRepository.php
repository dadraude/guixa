<?php

namespace Tests\Support\InMemory;

use Guixa\Ordering\Domain\ReceivedTotal;
use Guixa\Ordering\Domain\ReceivedTotalRepository;

/** @extends InMemoryRepository<ReceivedTotal> */
final class InMemoryReceivedTotalRepository extends InMemoryRepository implements ReceivedTotalRepository
{
    public function set(ReceivedTotal $total): void
    {
        $this->save($total);
    }

    public function referencedProductIds(array $productIds): array
    {
        return array_values(array_unique(array_filter($productIds, $this->hasProductReference(...))));
    }

    public function hasProductReference(string $productId): bool
    {
        foreach ($this->all() as $total) {
            if ($total->productId === $productId) {
                return true;
            }
        }

        return false;
    }

    public function ofProducer(string $cycleId, string $producerId): array
    {
        $totals = [];

        foreach ($this->all() as $total) {
            if ($total->cycleId === $cycleId && $total->producerId === $producerId) {
                $totals[$total->productId] = $total->received;
            }
        }

        return $totals;
    }

    protected function idOf(object $item): string
    {
        return $item->cycleId.'|'.$item->productId;
    }
}
