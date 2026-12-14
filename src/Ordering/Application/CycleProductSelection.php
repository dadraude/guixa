<?php

namespace Guixa\Ordering\Application;

use Guixa\Ordering\Domain\Cycle;
use Guixa\Ordering\Domain\Error\InvalidCycleProductSelection;
use Guixa\Ordering\Domain\ProductCatalog;
use Guixa\Ordering\Domain\ValueObject\OrderableProduct;

/** The product exceptions chosen when a producer joins a cycle (R4a), shared by opening a cycle and adding a producer. */
final readonly class CycleProductSelection
{
    public function __construct(private ProductCatalog $catalog) {}

    /**
     * @param  list<string>  $included  inactive weekly products added for this cycle only
     * @param  list<string>  $excluded  active weekly products left out of this cycle
     */
    public function validate(Cycle $cycle, array $included, array $excluded): void
    {
        $expectedActive = array_fill_keys($included, false) + array_fill_keys($excluded, true);
        if (count($expectedActive) !== count($included) + count($excluded)) {
            throw InvalidCycleProductSelection::create();
        }

        // Check exceptions under the same ordered product locks as classification and deletion.
        ksort($expectedActive, SORT_STRING);
        foreach ($expectedActive as $id => $active) {
            $product = $this->catalog->lockWeekly($id, expectedActive: $active);
            if ($product === null || ! $cycle->isParticipating($product->producerId)) {
                throw InvalidCycleProductSelection::create();
            }
        }
    }

    /**
     * The weekly products the producer offers in the cycle: the active ones and the included, minus the excluded.
     *
     * @param  list<string>  $included
     * @param  list<string>  $excluded
     * @return list<string>
     */
    public function chosenFor(string $producerId, array $included, array $excluded): array
    {
        $chosen = array_map(
            fn (OrderableProduct $product) => $product->id,
            $this->catalog->orderableOf($producerId, $included),
        );

        return array_values(array_diff($chosen, $excluded));
    }
}
