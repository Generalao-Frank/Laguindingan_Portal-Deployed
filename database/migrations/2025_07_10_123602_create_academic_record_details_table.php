<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * One learner's submitted grades for a classroom.
 *
 * Grades are DepEd quarterly grades on the 60–100 transmuted scale, so they
 * are stored as decimals with two places rather than the old 1.00–5.00 floats.
 * `final_grade` is the average of the three quarters.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('academic_record_details', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('academic_records_id')->nullable();
            $table->unsignedBigInteger('student_id')->nullable();
            $table->decimal('q1_grade', 5, 2)->nullable();
            $table->decimal('q2_grade', 5, 2)->nullable();
            $table->decimal('q3_grade', 5, 2)->nullable();
            $table->decimal('final_grade', 5, 2)->nullable();
            $table->string('remarks', 30)->nullable();   // Passed / Failed
            $table->timestamps();

            $table->foreign('academic_records_id')->references('id')->on('academic_records')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('academic_record_details');
    }
};
