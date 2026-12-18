<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Learners (Kinder – Grade 6).
 *
 * `lrn` is the DepEd Learner Reference Number: a 12-digit identifier that
 * follows the child across schools, so it replaces the old student_id.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->unsignedBigInteger('grade_level_id')->nullable();
            $table->unsignedBigInteger('section_id')->nullable();
            $table->string('lrn', 12)->nullable()->unique();
            $table->string('fname', 225);
            $table->string('lname', 225);
            $table->string('mname', 225)->nullable();
            $table->enum('gender', ['male', 'female'])->nullable();
            $table->date('dob')->nullable();
            $table->string('phone', 30)->nullable();          // guardian contact
            $table->string('guardian_name', 225)->nullable();
            $table->string('email', 100)->unique();
            $table->string('address', 200)->nullable();
            $table->string('about')->nullable();
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('grade_level_id')->references('id')->on('grade_levels')->onDelete('set null');
            $table->foreign('section_id')->references('id')->on('sections')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('students');
    }
};
