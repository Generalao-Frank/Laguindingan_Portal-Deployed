<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddConfigFieldsToQuizzesTable extends Migration
{
    public function up()
    {
        Schema::table('quizzes', function (Blueprint $table) {
            $table->string('quiz_image', 255)->nullable()->after('description');
            $table->string('category', 100)->nullable()->after('quiz_image');
            $table->string('difficulty', 50)->nullable()->after('category');
            $table->boolean('has_time_limit')->default(true)->after('time_limit');
            $table->unsignedTinyInteger('passing_score')->default(70)->after('has_time_limit');
            $table->unsignedSmallInteger('attempts_allowed')->default(1)->after('passing_score');
            $table->boolean('shuffle_questions')->default(true)->after('attempts_allowed');
            $table->boolean('show_results_immediately')->default(true)->after('shuffle_questions');
            $table->boolean('allow_retake')->default(true)->after('show_results_immediately');
            $table->boolean('show_correct_answers')->default(false)->after('allow_retake');
            $table->boolean('require_all_questions')->default(true)->after('show_correct_answers');
        });
    }

    public function down()
    {
        Schema::table('quizzes', function (Blueprint $table) {
            $table->dropColumn([
                'quiz_image',
                'category',
                'difficulty',
                'has_time_limit',
                'passing_score',
                'attempts_allowed',
                'shuffle_questions',
                'show_results_immediately',
                'allow_retake',
                'show_correct_answers',
                'require_all_questions',
            ]);
        });
    }
}
