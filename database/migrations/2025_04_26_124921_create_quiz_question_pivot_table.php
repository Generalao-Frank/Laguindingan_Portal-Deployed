<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateQuizQuestionPivotTable extends Migration
{
    public function up()
    {
        Schema::create('quiz_question', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quiz_id')->constrained()->onDelete('cascade');
            $table->foreignId('question_id')->constrained()->onDelete('cascade');
            $table->integer('order')->default(0);
            $table->integer('points')->default(1);
            $table->timestamps();
            
            $table->unique(['quiz_id', 'question_id']);
        });
    }

    public function down()
    {
        Schema::dropIfExists('quiz_question');
    }
}