<?php

namespace Guixa\Ordering\Domain;

/** The weekly products chosen for participants when they joined a cycle (R3c, R4a). */
interface CycleOfferRepository
{
    /**
     * Stores the chosen products of a participant. Choosing a product twice keeps one row.
     *
     * @param  list<string>  $productIds
     */
    public function choose(string $cycleId, array $productIds): void;

    /** @return list<string> ids of the products chosen in the cycle, ordered by id */
    public function chosenIn(string $cycleId): array;
}
