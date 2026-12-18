<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Classwork = one graded item in the DepEd class record.
 *
 * `type` maps directly onto the three class-record components, so every piece
 * of classwork lands in exactly one weighted column:
 *   written-work         → Written Works
 *   performance-task     → Performance Tasks
 *   quarterly-assessment → Quarterly Assessment
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('classwork', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id');
            $table->string('slug')->unique();
            $table->string('title', 100);
            $table->longText('instructions')->nullable();
            $table->enum('type', ['written-work', 'performance-task', 'quarterly-assessment']);
            $table->enum('quarter', ['first', 'second', 'third'])->default('first');
            $table->unsignedBigInteger('topic_id')->nullable();
            $table->float('points_possible')->nullable();
            $table->timestamp('due_date')->nullable();
            $table->boolean('published')->default(false);
            $table->boolean('close_after_due_date')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            $table->foreign('topic_id')->references('id')->on('classwork_topics')->onDelete('cascade');
            $table->foreignId('quiz_id')->nullable()->constrained('quizzes')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('classwork');
    }
};
