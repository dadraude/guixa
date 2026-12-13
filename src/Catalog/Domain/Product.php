<?php

namespace Guixa\Catalog\Domain;

use Guixa\Catalog\Domain\Error\InvalidContainersPerUnit;
use Guixa\Catalog\Domain\Error\InvalidPrice;
use Guixa\Catalog\Domain\Error\NameRequired;
use Guixa\Catalog\Domain\Error\ProductHasUnsettledLines;
use Guixa\Catalog\Domain\Error\UnitRequired;
use Guixa\Shared\Domain\Error\InvalidQuantity;
use Guixa\Shared\Domain\Money;
use Guixa\Shared\Domain\Quantity;

/** Something a producer offers to the cooperative (R1). */
final class Product
{
    private function __construct(
        public readonly string $id,
        public readonly string $producerId,
        private string $name,
        private string $unit,
        private Money $price,
        private bool $variable,
        private ?Quantity $containersPerUnit,
        private bool $active,
        public readonly bool $stock,
    ) {}

    /** @param  ?string  $containersPerUnit  A quantity with at most 3 decimals, greater than zero. */
    public static function create(
        string $id,
        string $producerId,
        string $name,
        string $unit,
        Money $price,
        bool $variable,
        ?string $containersPerUnit,
        bool $stock = false,
    ): self {
        $product = new self($id, $producerId, '', '', $price, $variable, null, true, $stock);
        $product->change($name, $unit, $price, $variable, $containersPerUnit);

        return $product;
    }

    public static function restore(
        string $id,
        string $producerId,
        string $name,
        string $unit,
        Money $price,
        bool $variable,
        ?Quantity $containersPerUnit,
        bool $active,
        bool $stock = false,
    ): self {
        return new self($id, $producerId, $name, $unit, $price, $variable, $containersPerUnit, $active, $stock);
    }

    /** @param  bool  $hasUnsettledLines  the product is on lines of a cycle that is not settled, which freezes its unit and variable flag (R1) */
    public function change(string $name, string $unit, Money $price, bool $variable, ?string $containersPerUnit, bool $hasUnsettledLines = false): void
    {
        $name = trim($name);
        $unit = trim($unit);

        if ($hasUnsettledLines && ($unit !== $this->unit || $variable !== $this->variable)) {
            throw ProductHasUnsettledLines::create();
        }

        if ($name === '') {
            throw NameRequired::create();
        }

        if ($unit === '') {
            throw UnitRequired::create();
        }

        if ($price->isNegative()) {
            throw InvalidPrice::create();
        }

        $containers = $this->parseContainers($containersPerUnit);

        $this->name = $name;
        $this->unit = $unit;
        $this->price = $price;
        $this->variable = $variable;
        $this->containersPerUnit = $containers;
    }

    public function deactivate(): void
    {
        $this->active = false;
    }

    public function reactivate(): void
    {
        $this->active = true;
    }

    public function name(): string
    {
        return $this->name;
    }

    public function unit(): string
    {
        return $this->unit;
    }

    public function price(): Money
    {
        return $this->price;
    }

    public function isVariable(): bool
    {
        return $this->variable;
    }

    public function containersPerUnit(): ?Quantity
    {
        return $this->containersPerUnit;
    }

    public function isActive(): bool
    {
        return $this->active;
    }

    public function isStock(): bool
    {
        return $this->stock;
    }

    /** @param list<string> $includedIds inactive weekly products explicitly offered for this cycle */
    public function isOfferedWeekly(array $includedIds): bool
    {
        return ! $this->stock && ($this->active || in_array($this->id, $includedIds, true));
    }

    private function parseContainers(?string $containersPerUnit): ?Quantity
    {
        if ($containersPerUnit === null) {
            return null;
        }

        try {
            $containers = Quantity::fromString($containersPerUnit);
        } catch (InvalidQuantity) {
            throw InvalidContainersPerUnit::create();
        }

        if ($containers->isZero()) {
            throw InvalidContainersPerUnit::create();
        }

        return $containers;
    }
}
