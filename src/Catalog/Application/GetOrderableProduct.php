<?php

namespace Guixa\Catalog\Application;

use Guixa\Catalog\Domain\ProducerRepository;
use Guixa\Catalog\Domain\ProductRepository;

/**
 * Internal query: other contexts use it through their own ports, so it takes no actor.
 * Ordering supplies the cycle's explicit inclusions. A producer must always be active (R3).
 */
final class GetOrderableProduct
{
    public function __construct(
        private readonly ProductRepository $products,
        private readonly ProducerRepository $producers,
    ) {}

    /** @param list<string> $includedIds */
    public function __invoke(string $productId, array $includedIds = []): ?OrderableProductData
    {
        $product = $this->products->get($productId);

        if ($product === null || ! $product->isOfferedWeekly($includedIds)) {
            return null;
        }

        if (! ($this->producers->get($product->producerId)?->isActive() ?? false)) {
            return null;
        }

        return OrderableProductData::of($product);
    }
}
