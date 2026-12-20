<?php

namespace Tests\Support\InMemory;

use Guixa\Catalog\Domain\StockAvailability;

final class FakeStockAvailability implements StockAvailability
{
    /** @var array<string, string> */
    public array $quantities = [];

    /** @var list<list<string>> */
    public array $requests = [];

    public function forProducts(array $productIds): array
    {
        $this->requests[] = $productIds;

        return array_intersect_key($this->quantities, array_flip($productIds));
    }
}
