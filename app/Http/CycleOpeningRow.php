<?php

namespace App\Http;

use Guixa\Ordering\Application\CycleOpeningData;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

/** What the opening dialog starts from: the reference cycle's choices applied to today's catalogue. */
#[TypeScript]
final readonly class CycleOpeningRow
{
    /** @param list<array{id: string, name: string, preselected: bool, products: list<array{id: string, name: string, unit: string, active: bool, selected: bool, new: bool}>}> $producers */
    public function __construct(
        public ?string $referenceCycleId,
        public ?string $suggestedPickupDate,
        public ?int $weekday,
        public array $producers,
    ) {}

    public static function from(CycleOpeningData $opening): self
    {
        return new self($opening->referenceCycleId, $opening->suggestedPickupDate, $opening->weekday, $opening->producers);
    }
}
