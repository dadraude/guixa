<?php

namespace App\Http\Controllers\Manage;

use App\Http\Controllers\Controller;
use App\Http\ProducerRow;
use Guixa\Catalog\Application\CreateProducer;
use Guixa\Catalog\Application\DeactivateProducer;
use Guixa\Catalog\Application\ListProducers;
use Guixa\Catalog\Application\ListProductStatuses;
use Guixa\Catalog\Application\ReactivateProducer;
use Guixa\Membership\Application\ListProducerAccounts;
use Guixa\Shared\Application\Actor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProducerController extends Controller
{
    public function index(Actor $actor, ListProducers $listProducers, ListProducerAccounts $listProducerAccounts, ListProductStatuses $listProducts): Response
    {
        $accounts = $listProducerAccounts($actor);
        $products = $listProducts($actor);

        return Inertia::render('Manage/Producers/Index', [
            'producers' => array_map(
                fn ($producer) => ProducerRow::from($producer, $accounts[$producer->id] ?? null, $products[$producer->id] ?? []),
                $listProducers($actor),
            ),
        ]);
    }

    public function store(Request $request, Actor $actor, CreateProducer $createProducer): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'cutoff_days_before' => ['required', 'integer'],
            'cutoff_time' => ['required', 'string'],
        ]);

        $createProducer($actor, $data['name'], (int) $data['cutoff_days_before'], $data['cutoff_time']);

        return to_route('manage.producers.index');
    }

    public function deactivate(string $producer, Actor $actor, DeactivateProducer $deactivateProducer): RedirectResponse
    {
        $deactivateProducer($actor, $producer);

        return back();
    }

    public function reactivate(string $producer, Actor $actor, ReactivateProducer $reactivateProducer): RedirectResponse
    {
        $reactivateProducer($actor, $producer);

        return back();
    }
}
