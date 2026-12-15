<?php

namespace Guixa\Ordering\Application;

/** What a manager starts opening a cycle from: the reference cycle's choices applied to today's catalogue (R4a). */
final readonly class CycleOpeningData
{
    /** @param  list<array{id: string, name: string, preselected: bool, products: list<array{id: string, name: string, unit: string, active: bool, selected: bool, new: bool}>}>  $producers by name, then id */
    public function __construct(
        public ?string $referenceCycleId,
        public ?string $suggestedPickupDate,
        public ?int $weekday,
        public array $producers,
    ) {}
}
