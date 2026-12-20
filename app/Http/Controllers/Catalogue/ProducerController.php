<?php

namespace App\Http\Controllers\Catalogue;

use App\Http\Controllers\Controller;
use App\Http\ProducerRow;
use Guixa\Catalog\Application\ListProducers;
use Guixa\Catalog\Application\ListProductStatuses;
use Guixa\Shared\Application\Actor;
use Inertia\Inertia;
use Inertia\Response;

/** The read-only producer list: administering producers stays with the Manager (R5). */
class ProducerController extends Controller
{
    public function index(Actor $actor, ListProducers $listProducers, ListProductStatuses $listProducts): Response
    {
        $products = $listProducts($actor);

        return Inertia::render('Catalogue/Producers/Index', [
            'producers' => array_map(
                fn ($producer) => ProducerRow::from($producer, null, $products[$producer->id] ?? []),
                $listProducers($actor),
            ),
        ]);
    }
}
