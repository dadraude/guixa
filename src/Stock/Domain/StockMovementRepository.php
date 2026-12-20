<?php

namespace Guixa\Stock\Domain;

use Guixa\Stock\Domain\ValueObject\SignedQuantity;

/** Append-only: there is no way to change or remove a movement (R28). */
interface StockMovementRepository
{
    public function nextId(): string;

    public function add(StockMovement $movement): void;

    /** @return list<StockMovement> oldest first */
    public function forProduct(string $productId): array;

    /** Any movement is permanent first-use evidence, even when net quantity is zero. */
    public function hasProductReference(string $productId): bool;

    /**
     * @param  list<string>  $productIds
     * @return list<string> Requested ids with retained references, including removed or zero-quantity records.
     */
    public function referencedProductIds(array $productIds): array;

    public function available(string $productId): SignedQuantity;

    /**
     * @param  list<string>|null  $productIds  Null selects the whole inventory.
     * @return array<string, SignedQuantity> Available stock by product id. Products without movements are absent.
     */
    public function availableByProduct(?array $productIds = null): array;
}
