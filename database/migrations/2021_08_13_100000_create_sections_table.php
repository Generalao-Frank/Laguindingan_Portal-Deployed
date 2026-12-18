<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A section is one homeroom group inside a grade level — "Grade 3 - Sampaguita".
 *
 * Created after `faculty` so the adviser foreign key resolves.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sections', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('grade_level_id');
            $table->unsignedBigInteger('sy_id')->nullable();
            $table->unsignedBigInteger('adviser_id')->nullable();
            $table->string('name', 60);           // 'Sampaguita', 'Rizal' …
            $table->string('room', 60)->nullable();
            $table->timestamps();

            $table->unique(['grade_level_id', 'name', 'sy_id'], 'sections_level_name_sy_unique');
            $table->foreign('grade_level_id')->references('id')->on('grade_levels')->onDelete('cascade');
            $table->foreign('sy_id')->references('id')->on('school_year')->onDelete('cascade');
            $table->foreign('adviser_id')->references('id')->on('faculty')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sections');
    }
};
