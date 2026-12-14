<?php

namespace Tests\Integration\Ordering;

use Guixa\Catalog\Infrastructure\Persistence\ProducerModel;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/** The migration reads cycles opened before the record existed as if it always had (plan 2026-12-14). */
final class CycleOfferBackfillTest extends TestCase
{
    use RefreshDatabase;

    private const CYCLE_A = '00000000-0000-7000-8000-0000000000c1';

    private const CYCLE_B = '00000000-0000-7000-8000-0000000000c2';

    private const BREAD = '00000000-0000-7000-8000-0000000000f1';

    private const RYE = '00000000-0000-7000-8000-0000000000f2';

    private const CAKE = '00000000-0000-7000-8000-0000000000f3';

    private const FLOUR = '00000000-0000-7000-8000-0000000000f4';

    private const IDLE = '00000000-0000-7000-8000-0000000000f5';

    private const JAM = '00000000-0000-7000-8000-0000000000f6';

    private function migration(): Migration
    {
        return require database_path('migrations/2026_12_14_000001_create_cycle_producer_offers_table.php');
    }

    private function seedOldCycles(): void
    {
        $baker = $this->producer('Baker');
        $other = $this->producer('Jammer');

        foreach ([self::CYCLE_A => '2026-11-07', self::CYCLE_B => '2026-11-14'] as $id => $pickupDate) {
            DB::table('cycles')->insert(['id' => $id, 'pickup_date' => $pickupDate]);
        }
        // The baker stopped participating in B; the jammer never took part.
        DB::table('cycle_producers')->insert([
            ['cycle_id' => self::CYCLE_A, 'producer_id' => $baker, 'participating' => true],
            ['cycle_id' => self::CYCLE_B, 'producer_id' => $baker, 'participating' => false],
        ]);

        $this->product(self::BREAD, $baker);
        $this->product(self::RYE, $baker);
        $this->product(self::CAKE, $baker, active: false);
        $this->product(self::FLOUR, $baker, stock: true);
        $this->product(self::IDLE, $baker, active: false);
        $this->product(self::JAM, $other);

        DB::table('product_unavailabilities')->insert(['cycle_id' => self::CYCLE_A, 'product_id' => self::RYE]);
        DB::table('cycle_product_inclusions')->insert(['cycle_id' => self::CYCLE_A, 'product_id' => self::CAKE]);
    }

    private function producer(string $name): string
    {
        return ProducerModel::query()->create([
            'name' => $name, 'active' => true, 'cutoff_days_before' => 3, 'cutoff_time' => '20:00',
        ])->id;
    }

    private function product(string $id, string $producerId, bool $active = true, bool $stock = false): void
    {
        DB::table('products')->insert([
            'id' => $id, 'producer_id' => $producerId, 'name' => "Product {$id}", 'unit' => 'unit',
            'price_cents' => 100, 'variable' => false, 'active' => $active, 'stock' => $stock,
        ]);
    }

    /** @return array<string, list<string>> */
    private function offers(): array
    {
        $offers = [];
        foreach (DB::table('cycle_producer_offers')->orderBy('product_id')->get() as $row) {
            $offers[$row->cycle_id][] = $row->product_id;
        }

        return $offers;
    }

    #[Test]
    public function each_existing_participant_gets_its_active_weekly_products_not_excluded_plus_its_inclusions(): void
    {
        $migration = $this->migration();
        $migration->down();
        $this->seedOldCycles();
        $unavailable = DB::table('product_unavailabilities')->count();
        $inclusions = DB::table('cycle_product_inclusions')->count();

        $migration->up();

        $this->assertSame([
            self::CYCLE_A => [self::BREAD, self::CAKE],
            self::CYCLE_B => [self::BREAD, self::RYE],
        ], $this->offers());
        $this->assertSame($unavailable, DB::table('product_unavailabilities')->count());
        $this->assertSame($inclusions, DB::table('cycle_product_inclusions')->count());
    }

    #[Test]
    public function the_migration_can_be_rolled_back_and_run_again_with_the_same_result(): void
    {
        $migration = $this->migration();
        $migration->down();
        $this->seedOldCycles();
        $migration->up();
        $first = $this->offers();

        $migration->down();
        $this->assertFalse(Schema::hasTable('cycle_producer_offers'));
        $migration->up();

        $this->assertSame($first, $this->offers());
    }
}
