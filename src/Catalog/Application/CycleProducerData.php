<?php

namespace Guixa\Catalog\Application;

final readonly class CycleProducerData
{
    /** @param list<array{id: string, name: string, unit: string, active: bool}> $products */
    public function __construct(
        public string $id,
        public string $name,
        public array $products,
    ) {}
}
