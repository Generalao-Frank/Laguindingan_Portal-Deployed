<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A classroom is one learning area taught to one section for a school year —
 * e.g. "Mathematics — Grade 3 Sampaguita".
 *
 * `quarter` is the quarter the teacher is currently working in; the class
 * record still keeps all three quarters. Weights are nullable so a classroom
 * falls back to the subject's DepEd defaults unless the teacher overrides them.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('classroom', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('sy_id');
            $table->unsignedBigInteger('faculty_id');
            $table->unsignedBigInteger('subject_id');
            $table->unsignedBigInteger('section_id')->nullable();
            $table->string('slug')->unique();
            $table->string('class_name');
            $table->enum('quarter', ['first', 'second', 'third'])->default('first');
            $table->enum('status', ['active', 'lock'])->default('active');
            $table->enum('show_grade', ['hide', 'show'])->default('hide');
            $table->string('hero_image', 100)->nullable();

            // Class-record weights. Null → inherit from the subject.
            $table->unsignedTinyInteger('ww_weight')->nullable();
            $table->unsignedTinyInteger('pt_weight')->nullable();
            $table->unsignedTinyInteger('qa_weight')->nullable();

            $table->timestamps();

            $table->foreign('faculty_id')->references('id')->on('faculty')->onDelete('cascade');
            $table->foreign('sy_id')->references('id')->on('school_year')->onDelete('cascade');
            $table->foreign('subject_id')->references('id')->on('subjects')->onDelete('cascade');
            $table->foreign('section_id')->references('id')->on('sections')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('classroom');
    }
};
