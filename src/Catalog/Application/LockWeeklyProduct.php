<?php

namespace Guixa\Catalog\Application;

use Guixa\Catalog\Domain\ProductRepository;

final class LockWeeklyProduct
{
    public function __construct(private readonly ProductRepository $products) {}

    public function __invoke(string $id, ?bool $expectedActive = null): ?OrderableProductData
    {
        $product = $this->products->getForUpdate($id);

        if ($product === null || $product->isStock()) {
            return null;
        }

        if ($expectedActive !== null && $product->isActive() !== $expectedActive) {
            return null;
        }

        return OrderableProductData::of($product);
    }
}
