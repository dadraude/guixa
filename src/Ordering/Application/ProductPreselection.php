<?php

namespace Guixa\Ordering\Application;

use Guixa\Ordering\Domain\CycleOfferRepository;
use Guixa\Ordering\Domain\CycleRepository;
use Guixa\Ordering\Domain\ProductCatalog;
use Guixa\Ordering\Domain\ValueObject\OrderableProduct;

/** What producers start with when they join a cycle: their choices in the reference cycle (R4a). */
final class ProductPreselection
{
    public function __construct(
        private readonly CycleRepository $cycles,
        private readonly CycleOfferRepository $offers,
        private readonly ProductCatalog $catalog,
    ) {}

    /**
     * Reads the reference cycle and its choices once, so one opening sees one snapshot. The latest cycle
     * that is not cancelled is the reference even when its pickup date is later; the cycle being added
     * to is never its own reference. A stopped participant still counts as having taken part.
     *
     * @param  list<string>  $producerIds
     * @return array{referenceCycleId: ?string, producers: array<string, array{preselected: bool, products: list<array{id: string, name: string, unit: string, active: bool, selected: bool, new: bool}>}>}
     */
    public function __invoke(array $producerIds, ?string $excludeCycleId = null): array
    {
        $reference = $this->cycles->latestNotCancelled($excludeCycleId);
        $chosen = $reference === null ? [] : array_flip($this->offers->chosenIn($reference->id));

        $producers = [];
        foreach ($producerIds as $producerId) {
            $participated = $reference?->hasProducer($producerId) ?? false;
            $producers[$producerId] = [
                'preselected' => $participated,
                'products' => $this->products($producerId, $participated, $chosen),
            ];
        }

        return ['referenceCycleId' => $reference?->id, 'producers' => $producers];
    }

    /**
     * Weekly products by name then id. Stock is never listed and a chosen product that is no longer
     * weekly is not in the catalogue's answer, so it is dropped.
     *
     * @param  array<string, int>  $chosen
     * @return list<array{id: string, name: string, unit: string, active: bool, selected: bool, new: bool}>
     */
    private function products(string $producerId, bool $participated, array $chosen): array
    {
        $active = array_flip(array_map(fn (OrderableProduct $product) => $product->id, $this->catalog->orderableOf($producerId)));
        $products = $this->catalog->allOf($producerId);
        // Same order as the catalogue lists (lower(name), id), so the dialog matches the rest of the page.
        usort($products, fn (OrderableProduct $a, OrderableProduct $b) => [mb_strtolower($a->name), $a->id] <=> [mb_strtolower($b->name), $b->id]);

        return array_map(function (OrderableProduct $product) use ($active, $participated, $chosen) {
            $isActive = isset($active[$product->id]);
            $isChosen = isset($chosen[$product->id]);

            return [
                'id' => $product->id,
                'name' => $product->name,
                'unit' => $product->unit,
                'active' => $isActive,
                'selected' => $isActive && (! $participated || $isChosen),
                'new' => $isActive && $participated && ! $isChosen,
            ];
        }, $products);
    }
}
