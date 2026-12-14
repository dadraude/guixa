<?php

namespace Tests\Support\Contracts;

use Guixa\Ordering\Domain\CycleOfferRepository;
use PHPUnit\Framework\Attributes\Test;

/** Behaviour every CycleOfferRepository promises; see ProbeNoteRepositoryContract for how it is shared. */
trait CycleOfferRepositoryContract
{
    abstract protected function repository(): CycleOfferRepository;

    private const CYCLE_A = '00000000-0000-7000-8000-0000000000c1';

    private const CYCLE_B = '00000000-0000-7000-8000-0000000000c2';

    private const BREAD_RYE = '00000000-0000-7000-8000-0000000000f1';

    private const BREAD_SPELT = '00000000-0000-7000-8000-0000000000f2';

    /** Lets an adapter that enforces foreign keys create the rows the offers refer to. */
    protected function referencedRowsExist(): void {}

    #[Test]
    public function it_reads_back_the_chosen_set_of_the_baker_and_keeps_cycles_apart(): void
    {
        $this->referencedRowsExist();
        $repository = $this->repository();

        $repository->choose(self::CYCLE_A, [self::BREAD_SPELT]);

        $this->assertSame([self::BREAD_SPELT], $repository->chosenIn(self::CYCLE_A));
        $this->assertSame([], $repository->chosenIn(self::CYCLE_B));
    }

    #[Test]
    public function choosing_a_product_twice_keeps_one_row_and_choosing_nothing_writes_nothing(): void
    {
        $this->referencedRowsExist();
        $repository = $this->repository();

        $repository->choose(self::CYCLE_A, [self::BREAD_SPELT, self::BREAD_RYE]);
        $repository->choose(self::CYCLE_A, [self::BREAD_SPELT]);
        $repository->choose(self::CYCLE_B, []);

        $this->assertSame([self::BREAD_RYE, self::BREAD_SPELT], $repository->chosenIn(self::CYCLE_A));
        $this->assertSame([], $repository->chosenIn(self::CYCLE_B));
    }
}
