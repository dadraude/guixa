<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cycle_producer_offers', function (Blueprint $table) {
            $table->foreignUuid('cycle_id')->constrained('cycles')->cascadeOnDelete();
            $table->foreignUuid('product_id')->constrained('products')->cascadeOnDelete();
            $table->primary(['cycle_id', 'product_id']);
        });

        $this->backfillExistingParticipants();
    }

    public function down(): void
    {
        Schema::dropIfExists('cycle_producer_offers');
    }

    /**
     * Cycles opened before the record existed read as if it always had: every active weekly product not marked
     * unavailable, plus the products included at opening. A later R3c mark reads as an opening exclusion (plan 2026-12-14).
     */
    private function backfillExistingParticipants(): void
    {
        DB::statement(<<<'SQL'
            INSERT INTO cycle_producer_offers (cycle_id, product_id)
            SELECT cp.cycle_id, p.id
            FROM cycle_producers cp
            JOIN products p ON p.producer_id = cp.producer_id
            WHERE (
                p.active = true AND p.stock = false
                AND NOT EXISTS (
                    SELECT 1 FROM product_unavailabilities u WHERE u.cycle_id = cp.cycle_id AND u.product_id = p.id
                )
            ) OR EXISTS (
                SELECT 1 FROM cycle_product_inclusions i WHERE i.cycle_id = cp.cycle_id AND i.product_id = p.id
            )
            ON CONFLICT DO NOTHING
        SQL);
    }
};
