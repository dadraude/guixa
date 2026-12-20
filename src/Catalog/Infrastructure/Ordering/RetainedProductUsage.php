<?php

namespace Guixa\Catalog\Infrastructure\Ordering;

use Guixa\Catalog\Domain\ProductUsage;
use Guixa\Ordering\Application\CheckProductUsage as CheckOrderingProductUsage;
use Guixa\Ordering\Application\ReadUsedProductIds as ReadOrderingProductIds;
use Guixa\Sales\Application\HasProductHistory;
use Guixa\Sales\Application\ReadUsedProductIds as ReadSalesProductIds;
use Guixa\Stock\Application\CheckProductUsage as CheckStockProductUsage;
use Guixa\Stock\Application\ReadUsedProductIds as ReadStockProductIds;

final class RetainedProductUsage implements ProductUsage
{
    public function __construct(
        private readonly CheckOrderingProductUsage $ordering,
        private readonly CheckStockProductUsage $stock,
        private readonly HasProductHistory $sales,
        private readonly ReadOrderingProductIds $ordersAndReceptions,
        private readonly ReadStockProductIds $movements,
        private readonly ReadSalesProductIds $baskets,
    ) {}

    public function usedAmong(array $productIds): array
    {
        if ($productIds === []) {
            return [];
        }

        return array_fill_keys([
            ...($this->ordersAndReceptions)($productIds),
            ...($this->movements)($productIds),
            ...($this->baskets)($productIds),
        ], true);
    }

    public function hasAny(string $productId): bool
    {
        return ($this->ordering)($productId, false) || $this->hasStockUse($productId);
    }

    public function hasStockUse(string $productId): bool
    {
        return ($this->stock)($productId) || ($this->ordering)($productId, true) || ($this->sales)($productId);
    }
}
