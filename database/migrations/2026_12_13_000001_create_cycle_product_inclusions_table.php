<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Keep the original inclusion even when the producer temporarily marks the product unavailable.
        Schema::create('cycle_product_inclusions', function (Blueprint $table) {
            $table->foreignUuid('cycle_id')->constrained('cycles');
            $table->foreignUuid('product_id')->constrained('products')->cascadeOnDelete();
            $table->primary(['cycle_id', 'product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cycle_product_inclusions');
    }
};
