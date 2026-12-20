<?php

namespace Guixa\Ordering\Application;

use Guixa\Ordering\Domain\OrderRepository;
use Guixa\Ordering\Domain\ReceivedTotalRepository;

/** Internal batch read for the producer catalogue. */
final class ReadUsedProductIds
{
    public function __construct(
        private readonly OrderRepository $orders,
        private readonly ReceivedTotalRepository $receivedTotals,
    ) {}

    /**
     * @param  list<string>  $productIds
     * @return list<string>
     */
    public function __invoke(array $productIds): array
    {
        return array_values(array_unique([
            ...$this->orders->referencedProductIds($productIds),
            ...$this->receivedTotals->referencedProductIds($productIds),
        ]));
    }
}
