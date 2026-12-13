<?php

namespace App\Http;

use Guixa\Catalog\Application\CycleProducerData;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

/** A producer and the weekly products to choose from at cycle opening. */
#[TypeScript]
final readonly class ProducerOptionRow
{
    /** @param list<array{id: string, name: string, unit: string, active: bool}> $products */
    public function __construct(
        public string $id,
        public string $name,
        public array $products,
    ) {}

    public static function from(CycleProducerData $producer): self
    {
        return new self($producer->id, $producer->name, $producer->products);
    }
}
