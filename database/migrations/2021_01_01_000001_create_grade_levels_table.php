<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Grade levels offered by the school — Kinder through Grade 6.
 *
 * Replaces the old `college` / `department` pair. Runs early because
 * `sections`, `students` and `subjects` all point at it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grade_levels', function (Blueprint $table) {
            $table->id();
            $table->string('name', 30)->unique();  // 'Kinder', 'Grade 1' …
            $table->string('code', 10)->unique();  // 'K', 'G1' …
            $table->unsignedTinyInteger('level_order');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('grade_levels');
    }
};
