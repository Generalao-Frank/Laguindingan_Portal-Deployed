<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Classwork = one graded item in the DepEd class record.
 *
 * `type` maps onto the three class-record components:
 *   written-work         → Written Works
 *   performance-task     → Performance Tasks
 *   quarterly-assessment → Quarterly Assessment
 *
 * Also: topics, attachments/links, scores, student submissions,
 * quiz attempts + answers, and per-classwork comments.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('classwork_topics', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id');
            $table->string('name');
            $table->text('description')->nullable();
            $table->unsignedInteger('order')->default(0);
            $table->timestamps();
            $table->softDeletes();
            $table->boolean('published')->default(false);

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
        });

        Schema::create('classwork', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id');
            $table->string('slug')->unique();
            $table->string('title', 100);
            $table->string('cover_image', 255)->nullable();
            $table->longText('instructions')->nullable();
            $table->enum('type', ['written-work', 'performance-task', 'quarterly-assessment']);
            $table->enum('quarter', ['first', 'second', 'third'])->default('first');
            $table->unsignedBigInteger('topic_id')->nullable();
            $table->float('points_possible')->nullable();
            $table->timestamp('due_date')->nullable();
            $table->boolean('published')->default(false);
            $table->boolean('allow_read_aloud')->default(true); // TTS accommodation during exams
            $table->boolean('close_after_due_date')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            $table->foreign('topic_id')->references('id')->on('classwork_topics')->onDelete('cascade');
            $table->foreignId('quiz_id')->nullable()->constrained('quizzes')->onDelete('cascade');
        });

        // Placeholder table (id + timestamps only), kept to match the existing database.
        Schema::create('rubrics', function (Blueprint $table) {
            $table->id();
            $table->timestamps();
        });

        Schema::create('classwork_attachments', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classwork_id');
            $table->string('file_link', 100);
            $table->string('ext', 5);
            $table->timestamps();

            $table->foreign('classwork_id')->references('id')->on('classwork')->onDelete('cascade');
        });

        Schema::create('classwork_links', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classwork_id');
            $table->string('link');
            $table->timestamps();

            $table->foreign('classwork_id')->references('id')->on('classwork')->onDelete('cascade');
        });

        Schema::create('classwork_scores', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classwork_id');
            $table->unsignedBigInteger('student_id');
            $table->double('score')->nullable();
            $table->enum('status', ['assigned', 'turned_in', 'graded', 'returned']);
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('graded_at')->nullable();
            $table->text('teacher_comment')->nullable();
            $table->text('private_comment')->nullable(); // teacher-only
            $table->timestamps();

            $table->foreign('classwork_id')->references('id')->on('classwork')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
            $table->unique(['classwork_id', 'student_id']); // one submission per student per item
        });

        Schema::create('student_submission', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classwork_id');
            $table->unsignedBigInteger('student_id')->nullable();
            $table->string('file_link', 100);
            $table->enum('type', ['link', 'file'])->nullable();
            $table->string('ext', 5);
            $table->timestamps();

            $table->foreign('classwork_id')->references('id')->on('classwork')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
        });

        Schema::create('class_quiz', function (Blueprint $table) {
            $table->id();
            $table->enum('status', ['pending', 'approved-admin', 'done', 'cancelled'])->default('pending');
            $table->date('date')->nullable();
            $table->time('time')->nullable();
            $table->timestamp('start_time')->nullable();
            $table->timestamp('end_time')->nullable();
            $table->unsignedBigInteger('classwork_id');
            $table->unsignedBigInteger('student_id');
            $table->timestamps();

            $table->foreign('classwork_id')->references('id')->on('classwork')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
        });

        // `answered_at` = when the device says the answer was given (answers are POSTed
        // in one batch, so created_at is identical across an attempt).
        Schema::create('class_quiz_questions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_quiz_id');
            $table->unsignedBigInteger('quiz_question_id');
            $table->string('answer');
            $table->timestamp('answered_at')->nullable();
            $table->smallInteger('no');
            $table->smallInteger('isCorrect');
            $table->smallInteger('points');
            $table->smallInteger('points_earned');
            $table->timestamps();

            $table->foreign('class_quiz_id')->references('id')->on('class_quiz')->onDelete('cascade');
            $table->foreign('quiz_question_id')->references('id')->on('quiz_question')->onDelete('cascade');
        });

        Schema::create('class_comments', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classwork_id');
            $table->unsignedBigInteger('user_id');
            $table->string('content');
            $table->boolean('is_read')->default(false);
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->foreign('classwork_id')->references('id')->on('classwork')->onDelete('cascade');
            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('class_comments');
        Schema::dropIfExists('class_quiz_questions');
        Schema::dropIfExists('class_quiz');
        Schema::dropIfExists('student_submission');
        Schema::dropIfExists('classwork_scores');
        Schema::dropIfExists('classwork_links');
        Schema::dropIfExists('classwork_attachments');
        Schema::dropIfExists('rubrics');
        Schema::dropIfExists('classwork');
        Schema::dropIfExists('classwork_topics');
    }
};
