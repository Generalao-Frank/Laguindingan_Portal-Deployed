<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Learning areas (Filipino, English, Mathematics, MAPEH …).
 *
 * Each subject carries the DepEd class-record weights for its learning area.
 * They live here rather than being hard-coded because the split differs per
 * area: Languages/AP/EsP use 30/50/20, Science & Math 40/40/20, and
 * MAPEH/EPP 20/60/20. A classroom may still override them.
 *
 * The rows themselves are seeded by SubjectSeeder.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->string('subject_name');
            $table->string('subject_code', 30)->unique();
            $table->unsignedBigInteger('grade_level_id')->nullable(); // null = all levels
            $table->text('description')->nullable();

            // Written Works / Performance Tasks / Quarterly Assessment. Must total 100.
            $table->unsignedTinyInteger('ww_weight')->default(40);
            $table->unsignedTinyInteger('pt_weight')->default(40);
            $table->unsignedTinyInteger('qa_weight')->default(20);

            $table->timestamps();

            $table->foreign('grade_level_id')->references('id')->on('grade_levels')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subjects');
    }
};
