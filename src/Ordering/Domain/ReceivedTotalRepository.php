<?php

namespace Guixa\Ordering\Domain;

use Guixa\Shared\Domain\Quantity;

interface ReceivedTotalRepository
{
    /** Stores the total, replacing the one the product had in the cycle. */
    public function set(ReceivedTotal $total): void;

    /** Any persisted reception row counts as use, including a zero total. */
    public function hasProductReference(string $productId): bool;

    /**
     * @param  list<string>  $productIds
     * @return list<string> Requested ids with retained references, including removed or zero-quantity records.
     */
    public function referencedProductIds(array $productIds): array;

    /** @return array<string, Quantity> the producer's recorded totals in the cycle, by product id */
    public function ofProducer(string $cycleId, string $producerId): array;
}
