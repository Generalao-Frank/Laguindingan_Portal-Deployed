<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * When each answer was actually given, as reported by the device.
 *
 * Answers are POSTed in a single batch at submit, so created_at/updated_at are
 * identical across every row of an attempt and reveal nothing about pacing.
 * With a real per-answer time, an answer can be lined up against the proctoring
 * timeline — e.g. a hard question answered seconds after returning from another
 * app, which is far stronger evidence than the excursion alone.
 */
class AddAnsweredAtToClassQuizQuestionsTable extends Migration
{
    public function up()
    {
        Schema::table('class_quiz_questions', function (Blueprint $table) {
            $table->timestamp('answered_at')->nullable()->after('answer');
        });
    }

    public function down()
    {
        Schema::table('class_quiz_questions', function (Blueprint $table) {
            $table->dropColumn('answered_at');
        });
    }
}
