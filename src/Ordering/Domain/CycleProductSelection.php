<?php

namespace Guixa\Ordering\Domain;

use Guixa\Ordering\Domain\Error\InvalidCycleProductSelection;
use Guixa\Ordering\Domain\ValueObject\OrderableProduct;

/** The product exceptions chosen when producers join a cycle (R4a), shared by opening a cycle and adding a producer. */
final class CycleProductSelection
{
    public function __construct(
        private readonly ProductCatalog $catalog,
        private readonly ProductAvailabilityRepository $availability,
    ) {}

    /**
     * @param  list<string>  $producerIds  the producers being added, the only ones the exceptions may belong to
     * @param  list<string>  $included  inactive weekly products added for this cycle only
     * @param  list<string>  $excluded  active weekly products left out of this cycle
     */
    public function validate(Cycle $cycle, array $producerIds, array $included, array $excluded): void
    {
        $expectedActive = array_fill_keys($included, false) + array_fill_keys($excluded, true);
        if (count($expectedActive) !== count($included) + count($excluded)) {
            throw InvalidCycleProductSelection::create();
        }

        // Check exceptions under the same ordered product locks as classification and deletion.
        ksort($expectedActive, SORT_STRING);
        foreach ($expectedActive as $id => $active) {
            $product = $this->catalog->lockWeekly($id, expectedActive: $active);
            if ($product === null || ! in_array($product->producerId, $producerIds, true) || ! $cycle->isParticipating($product->producerId)) {
                throw InvalidCycleProductSelection::create();
            }
        }
    }

    /**
     * @param  list<string>  $included
     * @param  list<string>  $excluded
     */
    public function apply(string $cycleId, array $included, array $excluded): void
    {
        foreach ($included as $productId) {
            $this->availability->includeInactive($cycleId, $productId);
        }
        foreach ($excluded as $productId) {
            $this->availability->markUnavailable($cycleId, $productId);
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
