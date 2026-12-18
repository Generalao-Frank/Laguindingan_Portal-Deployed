<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateQuestionsTable extends Migration
{
    public function up()
    {
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->references('id')->on('users')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('subject_id')->references('id')->on('subjects')->nullable()->constrained()->onDelete('cascade');
            $table->text('question');
            $table->enum('type', ['multiple-choice', 'true-false', 'short-answer'])->default('multiple-choice');
            $table->json('options')->nullable(); // Stores ABCD options as JSON
            $table->string('correct_answer');
            $table->string('question_image',100);
            $table->enum('difficulty', ['easy', 'medium', 'hard'])->default('easy');
            $table->text('explanation')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down()
    {
        Schema::dropIfExists('questions');
    }
}