<?php

namespace Tests\Unit\Ordering;

use Guixa\Ordering\Domain\CycleOfferRepository;
use PHPUnit\Framework\TestCase;
use Tests\Support\Contracts\CycleOfferRepositoryContract;
use Tests\Support\InMemory\InMemoryCycleOfferRepository;

final class InMemoryCycleOfferRepositoryTest extends TestCase
{
    use CycleOfferRepositoryContract;

    protected function repository(): CycleOfferRepository
    {
        return new InMemoryCycleOfferRepository;
    }
}
