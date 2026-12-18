<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddSyQuarterToQuestionsTable extends Migration
{
    public function up()
    {
        Schema::table('questions', function (Blueprint $table) {
            $table->unsignedBigInteger('sy_id')->nullable()->after('subject_id');
            $table->enum('quarter', ['first', 'second', 'third'])->nullable()->after('sy_id');

            $table->foreign('sy_id')->references('id')->on('school_year')->onDelete('set null');
        });
    }

    public function down()
    {
        Schema::table('questions', function (Blueprint $table) {
            $table->dropForeign(['sy_id']);
            $table->dropColumn(['sy_id', 'quarter']);
        });
    }
}
