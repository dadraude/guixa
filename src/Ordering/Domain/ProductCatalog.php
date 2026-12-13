<?php

namespace Guixa\Ordering\Domain;

use Guixa\Ordering\Domain\ValueObject\OrderableProduct;

/** What Ordering asks Catalog about products when a line is set (R3, R10). */
interface ProductCatalog
{
    /** Locks a weekly Catalog product for a first reference; inactive weekly products can still enter reception. */
    public function lockWeekly(string $productId): ?OrderableProduct;

    /** @param list<string> $includedIds inactive weekly products explicitly offered for this cycle */
    public function orderable(string $productId, array $includedIds = []): ?OrderableProduct;

    /**
     * @param  list<string>  $includedIds
     * @return list<OrderableProduct> weekly choices by name, empty for an unknown or deactivated producer
     */
    public function orderableOf(string $producerId, array $includedIds = []): array;

    /** @return list<OrderableProduct> every product of the producer by name, deactivated ones included (R14) */
    public function allOf(string $producerId): array;
}
