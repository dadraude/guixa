<?php

namespace Guixa\Stock\Application;

use Guixa\Stock\Domain\StockMovementRepository;

/** Internal batch read for the producer catalogue. */
final class ReadUsedProductIds
{
    public function __construct(
        private readonly StockMovementRepository $movements,
    ) {}

    /**
     * @param  list<string>  $productIds
     * @return list<string>
     */
    public function __invoke(array $productIds): array
    {
        return $this->movements->referencedProductIds($productIds);
    }
}
