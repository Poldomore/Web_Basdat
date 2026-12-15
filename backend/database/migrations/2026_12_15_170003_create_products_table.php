<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('brand_id')
                ->constrained()
                ->cascadeOnUpdate()
                ->restrictOnDelete();
            $table->foreignId('category_id')
                ->constrained()
                ->cascadeOnUpdate()
                ->restrictOnDelete();
            $table->string('model');
            $table->enum('audience', ['Men', 'Women', 'Kids', 'Unisex']);
            $table->decimal('price', 10, 2);
            $table->decimal('rating', 2, 1)->nullable();
            $table->unsignedInteger('reviews_count')->default(0);
            $table->string('image');
            $table->timestamps();

            $table->unique(['brand_id', 'model']);
            $table->index('audience');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
