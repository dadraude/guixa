<?php

namespace App\Http\Controllers\Manage;

use App\Http\Controllers\Controller;
use Guixa\Ordering\Application\AddParticipant;
use Guixa\Ordering\Application\ParticipateAgain;
use Guixa\Ordering\Application\StopParticipating;
use Guixa\Shared\Application\Actor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CycleParticipantController extends Controller
{
    public function store(Request $request, string $cycle, string $producer, Actor $actor, AddParticipant $addParticipant): RedirectResponse
    {
        $data = $request->validate([
            'included_product_ids' => ['nullable', 'array', 'list'],
            'included_product_ids.*' => ['uuid', 'distinct:ignore_case'],
            'excluded_product_ids' => ['nullable', 'array', 'list'],
            'excluded_product_ids.*' => ['uuid', 'distinct:ignore_case'],
        ]);

        // The domain checks ownership, weekly and active state of every id, saving nothing when one is invalid.
        $addParticipant($actor, $cycle, $producer, $data['included_product_ids'] ?? [], $data['excluded_product_ids'] ?? []);

        return back();
    }

    public function update(string $cycle, string $producer, Actor $actor, ParticipateAgain $participateAgain): RedirectResponse
    {
        $participateAgain($actor, $cycle, $producer);

        return back();
    }

    public function destroy(string $cycle, string $producer, Actor $actor, StopParticipating $stopParticipating): RedirectResponse
    {
        $stopParticipating($actor, $cycle, $producer);

        return back();
    }
}
