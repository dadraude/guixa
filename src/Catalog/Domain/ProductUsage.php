<?php

namespace Guixa\Catalog\Domain;

/** Product references are derived from retained source records, never a marker on Product. */
interface ProductUsage
{
    /**
     * @param  list<string>  $productIds
     * @return array<string, true> The requested products with any retained history, keyed by id.
     */
    public function usedAmong(array $productIds): array;

    public function hasAny(string $productId): bool;

    public function hasStockUse(string $productId): bool;
}
