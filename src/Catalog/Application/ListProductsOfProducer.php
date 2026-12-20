<?php

namespace Guixa\Catalog\Application;

use Guixa\Catalog\Domain\Product;
use Guixa\Catalog\Domain\ProductRepository;
use Guixa\Catalog\Domain\ProductUsage;
use Guixa\Catalog\Domain\StockAvailability;
use Guixa\Shared\Application\Actor;
use Illuminate\Support\Facades\Gate;

final class ListProductsOfProducer
{
    public function __construct(
        private readonly ProductRepository $products,
        private readonly ProductUsage $usage,
        private readonly StockAvailability $availability,
    ) {}

    /** @return list<ProductAdministrationData> */
    public function __invoke(Actor $actor, string $producerId): array
    {
        $gate = Gate::forUser($actor);
        $gate->authorize('administer-catalogue');
        $products = $this->products->listByProducer($producerId);
        if ($products === []) {
            return [];
        }

        $ids = $stockIds = [];
        foreach ($products as $product) {
            $ids[] = $product->id;
            if ($product->isStock()) {
                $stockIds[] = $product->id;
            }
        }
        $used = $this->usage->usedAmong($ids);
        $available = $stockIds === [] ? [] : $this->availability->forProducts($stockIds);
        $canAdminister = $gate->allows('administer-catalogue');

        return array_map(
            fn (Product $product) => ProductAdministrationData::of(
                $product,
                isset($used[$product->id]),
                canEdit: $product->isStock() ? $canAdminister : $gate->allows('update', $product),
                canChangeClassification: $canAdminister,
                canDelete: $gate->allows('delete', $product),
                available: $product->isStock() ? ($available[$product->id] ?? '0.000') : null,
            ),
            $products,
        );
    }
}
