<?php

namespace Guixa\Ordering\Domain;

/** Cycle exceptions to the weekly catalogue (R3c, R4a). An unavailability takes precedence over an inclusion. */
interface ProductAvailabilityRepository
{
    public function includeInactive(string $cycleId, string $productId): void;

    /** @return list<string> inactive weekly products explicitly included at opening */
    public function includedIn(string $cycleId): array;

    /** Marking a product that is already unavailable changes nothing. */
    public function markUnavailable(string $cycleId, string $productId): void;

    /** Marking a product that is available changes nothing. */
    public function markAvailable(string $cycleId, string $productId): void;

    /** @return list<string> ids of the products unavailable in the cycle */
    public function unavailableIn(string $cycleId): array;
}
