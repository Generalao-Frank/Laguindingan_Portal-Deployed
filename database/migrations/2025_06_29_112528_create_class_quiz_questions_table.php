<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateClassQuizQuestionsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('class_quiz_questions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_quiz_id');
            $table->unsignedBigInteger('quiz_question_id');
            $table->string('answer');
            $table->smallInteger('no'); 
            $table->smallInteger('isCorrect');
            $table->smallInteger('points');
            $table->smallInteger('points_earned');
            $table->foreign('class_quiz_id')->references('id')->on('class_quiz')->onDelete('cascade');
            $table->foreign('quiz_question_id')->references('id')->on('quiz_question')->onDelete('cascade');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('class_quiz_questions');
    }
}
