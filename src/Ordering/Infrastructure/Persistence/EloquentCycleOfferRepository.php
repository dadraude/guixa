<?php

namespace Guixa\Ordering\Infrastructure\Persistence;

use Guixa\Ordering\Domain\CycleOfferRepository;
use Illuminate\Support\Facades\DB;

final class EloquentCycleOfferRepository implements CycleOfferRepository
{
    public function choose(string $cycleId, array $productIds): void
    {
        DB::table('cycle_producer_offers')->insertOrIgnore(
            array_map(fn (string $productId) => ['cycle_id' => $cycleId, 'product_id' => $productId], $productIds),
        );
    }

    public function chosenIn(string $cycleId): array
    {
        $ids = DB::table('cycle_producer_offers')
            ->where('cycle_id', $cycleId)
            ->orderBy('product_id')
            ->pluck('product_id')
            ->map(fn (mixed $productId) => (string) $productId)
            ->all();

        return array_values($ids);
    }
}
