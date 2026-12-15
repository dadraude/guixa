<?php

namespace Guixa\Ordering\Application;

use Guixa\Shared\Application\Actor;
use Illuminate\Support\Facades\Gate;

final class PrepareParticipant
{
    public function __construct(private readonly ProductPreselection $preselection) {}

    /**
     * The producer's products as its step starts when it is added to an open cycle (R4a). The reference
     * is the latest other cycle, as the cycle itself cannot be it.
     *
     * @return list<array{id: string, name: string, unit: string, active: bool, selected: bool, new: bool}>
     */
    public function __invoke(Actor $actor, string $cycleId, string $producerId): array
    {
        Gate::forUser($actor)->authorize('manage');

        return ($this->preselection)([$producerId], $cycleId)['producers'][$producerId]['products'];
    }
}
