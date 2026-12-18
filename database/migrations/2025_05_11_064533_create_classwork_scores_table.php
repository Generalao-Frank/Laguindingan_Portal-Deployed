<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateClassworkScoresTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('classwork_scores', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classwork_id');
            $table->unsignedBigInteger('student_id');
            $table->double('score')->nullable(); // Actual score receivedss
            $table->enum('status', ['assigned', 'turned_in', 'graded', 'returned']);
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('graded_at')->nullable();
            $table->text('teacher_comment')->nullable();
            $table->text('private_comment')->nullable(); // Only visible to teacher
            $table->timestamps();

            $table->foreign('classwork_id')->references('id')->on('classwork')->unsigned()->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->unsigned()->onDelete('cascade');

            $table->unique(['classwork_id', 'student_id']); // One submission per student per assignment
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('classwork_scores');
    }
}
