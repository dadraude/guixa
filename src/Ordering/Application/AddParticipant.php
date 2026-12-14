<?php

namespace Guixa\Ordering\Application;

use Guixa\Ordering\Domain\CycleOfferRepository;
use Guixa\Ordering\Domain\CycleProductSelection;
use Guixa\Ordering\Domain\CycleRepository;
use Guixa\Ordering\Domain\Error\CycleNotFound;
use Guixa\Ordering\Domain\Error\ProducerNotActive;
use Guixa\Ordering\Domain\ProducerCutoffRules;
use Guixa\Shared\Application\Actor;
use Guixa\Shared\Application\TransactionRunner;
use Guixa\Shared\Domain\Clock;
use Illuminate\Support\Facades\Gate;

final class AddParticipant
{
    public function __construct(
        private readonly CycleRepository $cycles,
        private readonly ProducerCutoffRules $rules,
        private readonly TransactionRunner $transactions,
        private readonly Clock $clock,
        private readonly CycleProductSelection $selection,
        private readonly CycleOfferRepository $offers,
    ) {}

    /**
     * Makes a producer participate in the cycle; its cutoff comes from its default as it is now (R4a, R5).
     * Records the products chosen for it: every active weekly product unless exceptions are given.
     *
     * @param  list<string>  $includedProductIds  inactive weekly products added for this cycle only
     * @param  list<string>  $excludedProductIds  active weekly products left out of this cycle
     */
    public function __invoke(Actor $actor, string $cycleId, string $producerId, array $includedProductIds = [], array $excludedProductIds = []): void
    {
        Gate::forUser($actor)->authorize('manage');

        $rule = $this->rules->activeRuleOf($producerId) ?? throw ProducerNotActive::withId($producerId);
        $now = $this->clock->now()->setTimezone($this->clock->timezone());

        $this->transactions->run(function () use ($cycleId, $producerId, $rule, $now, $includedProductIds, $excludedProductIds) {
            $cycle = $this->cycles->getForUpdate($cycleId) ?? throw CycleNotFound::withId($cycleId);
            $alreadyIn = $cycle->hasProducer($producerId);
            $cycle->addParticipant($producerId, $rule, $now);
            if ($alreadyIn) {
                return; // It keeps its cutoff and its recorded choice.
            }

            $this->selection->validate($cycle, [$producerId], $includedProductIds, $excludedProductIds);
            $this->cycles->add($cycle);
            $this->offers->choose($cycleId, $this->selection->chosenFor($producerId, $includedProductIds, $excludedProductIds));
            $this->selection->apply($cycleId, $includedProductIds, $excludedProductIds);
        });
    }
}
