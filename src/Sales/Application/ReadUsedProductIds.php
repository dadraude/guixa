<?php

namespace Guixa\Sales\Application;

use Guixa\Sales\Domain\BasketRepository;

/** Internal batch read for the producer catalogue. */
final class ReadUsedProductIds
{
    public function __construct(
        private readonly BasketRepository $baskets,
    ) {}

    /**
     * @param  list<string>  $productIds
     * @return list<string>
     */
    public function __invoke(array $productIds): array
    {
        return $this->baskets->referencedProductIds($productIds);
    }
}
