<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddSectionFieldsToQuizQuestionTable extends Migration
{
    public function up()
    {
        Schema::table('quiz_question', function (Blueprint $table) {
            $table->string('section_id')->nullable()->after('question_id');
            $table->string('section_title')->nullable()->after('section_id');
            $table->text('section_instructions')->nullable()->after('section_title');
            $table->integer('section_order')->default(0)->after('section_instructions');
        });
    }

    public function down()
    {
        Schema::table('quiz_question', function (Blueprint $table) {
            $table->dropColumn([
                'section_id',
                'section_title',
                'section_instructions',
                'section_order',
            ]);
        });
    }
}
