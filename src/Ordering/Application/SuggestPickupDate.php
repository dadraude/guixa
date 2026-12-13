<?php

namespace Guixa\Ordering\Application;

use Guixa\Ordering\Domain\ValueObject\PickupWeekday;
use Guixa\Shared\Application\Actor;
use Guixa\Shared\Domain\Clock;
use Illuminate\Support\Facades\Gate;

final class SuggestPickupDate
{
    public function __construct(private readonly Clock $clock) {}

    /** @param list<CycleData> $cycles cycles already loaded for the manager */
    public function __invoke(Actor $actor, ?int $weekday, array $cycles): ?string
    {
        Gate::forUser($actor)->authorize('manage');
        if ($weekday === null) {
            return null;
        }

        $taken = [];
        foreach ($cycles as $cycle) {
            if (! $cycle->cancelled) {
                $taken[$cycle->pickupDate] = true;
            }
        }

        $pickup = PickupWeekday::of($weekday);
        $date = $this->clock->now()->setTimezone($this->clock->timezone());
        do {
            $date = $date->modify('+1 day');
        } while (! $pickup->includes($date));

        while (isset($taken[$date->format('Y-m-d')])) {
            $date = $date->modify('+1 week');
        }

        return $date->format('Y-m-d');
    }
}
