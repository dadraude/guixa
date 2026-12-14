<?php

namespace Tests\Integration\Ordering;

use Guixa\Catalog\Infrastructure\Persistence\ProducerModel;
use Guixa\Ordering\Domain\CycleOfferRepository;
use Guixa\Ordering\Infrastructure\Persistence\EloquentCycleOfferRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\Contracts\CycleOfferRepositoryContract;
use Tests\TestCase;

final class EloquentCycleOfferRepositoryTest extends TestCase
{
    use CycleOfferRepositoryContract;
    use RefreshDatabase;

    protected function repository(): CycleOfferRepository
    {
        return new EloquentCycleOfferRepository;
    }

    protected function referencedRowsExist(): void
    {
        foreach ([self::CYCLE_A => '2026-11-07', self::CYCLE_B => '2026-11-14'] as $id => $pickupDate) {
            DB::table('cycles')->insertOrIgnore(['id' => $id, 'pickup_date' => $pickupDate]);
        }

        $baker = ProducerModel::query()->firstOrCreate(['name' => 'Baker'], [
            'active' => true, 'cutoff_days_before' => 3, 'cutoff_time' => '20:00',
        ]);

        foreach ([self::BREAD_RYE, self::BREAD_SPELT] as $id) {
            DB::table('products')->insertOrIgnore([
                'id' => $id, 'producer_id' => $baker->id, 'name' => "Bread {$id}", 'unit' => 'unit', 'price_cents' => 100, 'variable' => false,
            ]);
        }
    }
}
