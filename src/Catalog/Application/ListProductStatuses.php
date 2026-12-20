<?php

namespace Guixa\Catalog\Application;

use Guixa\Catalog\Domain\ProductRepository;
use Guixa\Shared\Application\Actor;
use Illuminate\Support\Facades\Gate;

/** The two producer directories need no stock ledger or first-use checks to switch products. */
final class ListProductStatuses
{
    public function __construct(private readonly ProductRepository $products) {}

    /** @return array<string, list<array{id: string, name: string, unit: string, stock: bool, active: bool}>> */
    public function __invoke(Actor $actor): array
    {
        Gate::forUser($actor)->authorize('administer-catalogue');

        return $this->products->statusesByProducer();
    }
}
