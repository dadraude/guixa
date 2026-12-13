<?php

namespace Guixa\Catalog\Application;

use Guixa\Catalog\Domain\ProducerRepository;
use Guixa\Catalog\Domain\Product;
use Guixa\Catalog\Domain\ProductRepository;

/** Internal query for Ordering. Unknown or inactive producers never have a weekly offer (R3). */
final class ListOrderableProducts
{
    public function __construct(
        private readonly ProductRepository $products,
        private readonly ProducerRepository $producers,
    ) {}

    /**
     * @param  list<string>  $includedIds
     * @return list<OrderableProductData> by name
     */
    public function __invoke(string $producerId, array $includedIds = []): array
    {
        if (! ($this->producers->get($producerId)?->isActive() ?? false)) {
            return [];
        }

        $offered = array_filter($this->products->listByProducer($producerId), fn (Product $product) => $product->isOfferedWeekly($includedIds));

        return array_values(array_map(OrderableProductData::of(...), $offered));
    }
}
