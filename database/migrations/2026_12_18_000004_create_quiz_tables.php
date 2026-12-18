<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Question bank and quizzes.
 *
 * Quizzes are owned by the teacher who wrote them (`created_by`).
 * `config_id` is nullable — nothing in the app sets it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('configuration_settings', function (Blueprint $table) {
            $table->id();
            $table->string('section_name', 100)->nullable();
            $table->text('section_instruction')->nullable();
            $table->string('question_type', 100)->nullable();
            $table->timestamps();
        });

        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('sy_id')->nullable();
            $table->enum('quarter', ['first', 'second', 'third'])->nullable();
            $table->text('question');
            $table->enum('type', ['multiple-choice', 'true-false', 'short-answer'])->default('multiple-choice');
            $table->json('options')->nullable();
            $table->string('correct_answer');
            $table->string('question_image')->nullable();
            $table->enum('difficulty', ['easy', 'medium', 'hard'])->default('easy');
            $table->unsignedSmallInteger('points')->default(1);
            $table->text('explanation')->nullable();
            $table->json('rubric')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('sy_id')->references('id')->on('school_year')->onDelete('set null');
        });

        Schema::create('quizzes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('quiz_image', 255)->nullable();
            $table->string('category', 100)->nullable();
            $table->string('difficulty', 50)->nullable();
            $table->integer('time_limit')->nullable()->comment('In minutes');
            $table->boolean('has_time_limit')->default(true);
            $table->unsignedTinyInteger('passing_score')->default(70);
            $table->unsignedSmallInteger('attempts_allowed')->default(1);
            $table->boolean('shuffle_questions')->default(true);
            $table->boolean('show_results_immediately')->default(true);
            $table->boolean('allow_retake')->default(true);
            $table->boolean('show_correct_answers')->default(false);
            $table->boolean('require_all_questions')->default(true);
            $table->boolean('is_published')->default(false);
            $table->timestamp('published_at')->nullable();
            $table->double('total_points');
            $table->foreignId('config_id')->nullable()->constrained('configuration_settings')->nullOnDelete();
            $table->foreignId('subject_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('quiz_question', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quiz_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->string('section_id')->nullable();
            $table->string('section_title')->nullable();
            $table->text('section_instructions')->nullable();
            $table->integer('section_order')->default(0);
            $table->integer('order')->default(0);
            $table->integer('points')->default(1);
            $table->timestamps();

            $table->unique(['quiz_id', 'question_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quiz_question');
        Schema::dropIfExists('quizzes');
        Schema::dropIfExists('questions');
        Schema::dropIfExists('configuration_settings');
    }
};
