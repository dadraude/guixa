<?php

namespace Guixa\Ordering\Application;

use Guixa\Shared\Application\Actor;
use Illuminate\Support\Facades\Gate;

final class PrepareCycleOpening
{
    public function __construct(private readonly ProductPreselection $preselection) {}

    /**
     * @param  array<string, string>  $activeProducers  name by id of the producers that can take part
     * @param  ?int  $weekday  the cooperative's pickup weekday
     * @param  ?string  $suggestedPickupDate  the first free pickup on it (R4)
     */
    public function __invoke(Actor $actor, array $activeProducers, ?int $weekday, ?string $suggestedPickupDate): CycleOpeningData
    {
        Gate::forUser($actor)->authorize('manage');

        $ids = array_keys($activeProducers);
        // Same order as the catalogue lists (lower(name), id), so the dialog matches the rest of the page.
        usort($ids, fn (string $a, string $b) => [mb_strtolower($activeProducers[$a]), $a] <=> [mb_strtolower($activeProducers[$b]), $b]);
        $preselection = ($this->preselection)($ids);

        return new CycleOpeningData(
            $preselection['referenceCycleId'],
            $suggestedPickupDate,
            $weekday,
            array_map(fn (string $id) => ['id' => $id, 'name' => $activeProducers[$id], ...$preselection['producers'][$id]], $ids),
        );
    }
}
