<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Daily attendance, marked by the teacher.
 *
 * Attendance is tracked for monitoring only — it is deliberately not part of
 * the DepEd quarterly grade computation.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id')->nullable();
            $table->unsignedBigInteger('student_id')->nullable();
            $table->dateTime('date_time');
            $table->enum('quarter', ['first', 'second', 'third'])->default('first');
            $table->enum('status', ['present', 'late', 'absent', 'excused'])->default('present');
            $table->string('notes', 200)->nullable();
            $table->timestamps();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance');
    }
};
