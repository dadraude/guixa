<?php

namespace App\Http\Controllers\Manage;

use App\Http\ContainerCountRow;
use App\Http\Controllers\Controller;
use App\Http\CycleOpeningRow;
use App\Http\CycleRow;
use App\Http\CycleSummaryRow;
use App\Http\ProducerOptionRow;
use Guixa\Catalog\Application\CycleProducerData;
use Guixa\Catalog\Application\ListCycleProducers;
use Guixa\Catalog\Application\ListProducers;
use Guixa\Catalog\Application\ProducerData;
use Guixa\Ordering\Application\CountPendingCollectionsByCycle;
use Guixa\Ordering\Application\CycleData;
use Guixa\Ordering\Application\GetContainerCount;
use Guixa\Ordering\Application\GetCycleSummary;
use Guixa\Ordering\Application\GetPickupWeekday;
use Guixa\Ordering\Application\ListCycles;
use Guixa\Ordering\Application\OpenCycle;
use Guixa\Ordering\Application\PrepareCycleOpening;
use Guixa\Ordering\Application\PrepareParticipant;
use Guixa\Ordering\Application\SuggestPickupDate;
use Guixa\Ordering\Domain\Error\CycleNotFound;
use Guixa\Shared\Application\Actor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CycleController extends Controller
{
    public function index(
        Request $request,
        Actor $actor,
        ListCycles $listCycles,
        ListProducers $listProducers,
        ListCycleProducers $listCycleProducers,
        GetPickupWeekday $getPickupWeekday,
        SuggestPickupDate $suggestPickupDate,
        CountPendingCollectionsByCycle $pendingCollections,
        PrepareCycleOpening $prepareCycleOpening,
        PrepareParticipant $prepareParticipant,
    ): Response {
        $cycles = $listCycles($actor);
        $weekday = $getPickupWeekday($actor);
        $producers = $listProducers($actor);
        $names = array_column(array_map(fn (ProducerData $producer) => ['id' => $producer->id, 'name' => $producer->name], $producers), 'name', 'id');
        $cycleProducers = $listCycleProducers($actor);
        $activeProducerNames = array_column(array_map(fn (CycleProducerData $producer) => ['id' => $producer->id, 'name' => $producer->name], $cycleProducers), 'name', 'id');
        $suggestedPickupDate = $suggestPickupDate($actor, $weekday, $cycles);

        return Inertia::render('Manage/Cycles/Index', [
            'cycles' => array_map(fn ($cycle) => CycleRow::from($cycle, $names), $cycles),
            'producers' => array_map(ProducerOptionRow::from(...), $cycleProducers),
            'pickupWeekday' => $weekday,
            'suggestedPickupDate' => $suggestedPickupDate,
            // Read once when the dialog asks for it, so the reference cycle cannot change during the opening (R4a).
            'opening' => Inertia::optional(fn () => CycleOpeningRow::from($prepareCycleOpening(
                $actor,
                $activeProducerNames,
                $weekday,
                $suggestedPickupDate,
            ))),
            // The producer being added to an open cycle, read when its dialog asks: the cycle is never its own reference (R4a).
            'participant' => Inertia::optional(fn () => $this->participantProducts($request, $actor, $prepareParticipant, $cycles, $activeProducerNames)),
            'pendingCollections' => $pendingCollections($actor),
        ]);
    }

    /**
     * @param  list<CycleData>  $cycles
     * @param  array<string, string>  $activeProducerNames
     * @return list<array{id: string, name: string, unit: string, active: bool, selected: bool, new: bool}>
     */
    private function participantProducts(Request $request, Actor $actor, PrepareParticipant $prepareParticipant, array $cycles, array $activeProducerNames): array
    {
        $cycle = $request->query('participant_cycle');
        $producer = $request->query('participant_producer');
        abort_unless(
            is_string($cycle) && is_string($producer) && Str::isUuid($cycle)
                && in_array($cycle, array_map(fn (CycleData $row) => $row->id, $cycles), true)
                && isset($activeProducerNames[$producer]),
            404,
        );

        return $prepareParticipant($actor, $cycle, $producer);
    }

    public function show(string $cycle, Actor $actor, GetCycleSummary $getCycleSummary, GetContainerCount $getContainerCount, ListCycles $listCycles, ListProducers $listProducers, CountPendingCollectionsByCycle $pendingCollections): Response
    {
        try {
            $summary = $getCycleSummary($actor, $cycle);
            $containers = $getContainerCount($actor, $cycle);
        } catch (CycleNotFound) {
            abort(404);
        }

        $names = array_column(array_map(fn (ProducerData $producer) => ['id' => $producer->id, 'name' => $producer->name], $listProducers($actor)), 'name', 'id');

        // The list's own row, not GetCycle: only ListCycles computes which orders can be sent by hand (D31).
        $row = collect($listCycles($actor))->firstWhere('id', $cycle) ?? abort(404);

        return Inertia::render('Manage/Cycles/Show', [
            'cycle' => CycleRow::from($row, $names),
            'summary' => CycleSummaryRow::from($summary, $names),
            'containers' => ContainerCountRow::from($containers),
            'pendingCollections' => $this->pendingCollectionsLink($pendingCollections($actor)[$cycle] ?? 0, $cycle),
        ]);
    }

    public function store(Request $request, Actor $actor, OpenCycle $openCycle): RedirectResponse
    {
        $data = $request->validate([
            'pickup_date' => ['required', 'string'],
            'producer_ids' => ['nullable', 'array', 'list'],
            'producer_ids.*' => ['uuid', 'distinct:ignore_case'],
            'included_product_ids' => ['nullable', 'array', 'list'],
            'included_product_ids.*' => ['uuid', 'distinct:ignore_case'],
            'excluded_product_ids' => ['nullable', 'array', 'list'],
            'excluded_product_ids.*' => ['uuid', 'distinct:ignore_case'],
            'pickup_weekday' => ['nullable', 'integer', 'between:1,7'],
            'permanent' => ['required_with:pickup_weekday', 'boolean'],
        ]);

        $openCycle(
            $actor,
            $data['pickup_date'],
            array_values($data['producer_ids'] ?? []),
            isset($data['pickup_weekday']) ? (int) $data['pickup_weekday'] : null,
            (bool) ($data['permanent'] ?? false),
            $data['included_product_ids'] ?? [],
            $data['excluded_product_ids'] ?? [],
        );

        return to_route('manage.cycles.index');
    }

    /** @return array{count: int, href: ?string} */
    private function pendingCollectionsLink(int $count, string $cycle): array
    {
        return [
            'count' => $count,
            'href' => $count === 0 ? null : route('finance.baskets.index', ['pending' => 1, 'cycle' => $cycle], false),
        ];
    }
}
