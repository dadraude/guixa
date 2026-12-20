<?php

namespace Tests\Support\InMemory;

use Guixa\Membership\Domain\ProducerDirectory;

final class FakeProducerDirectory implements ProducerDirectory
{
    /** @var array<string, bool> */
    private array $known = [];

    public function know(string $producerId, bool $active = true): void
    {
        $this->known[$producerId] = $active;
    }

    public function isActive(string $producerId): ?bool
    {
        return $this->known[$producerId] ?? null;
    }
}
