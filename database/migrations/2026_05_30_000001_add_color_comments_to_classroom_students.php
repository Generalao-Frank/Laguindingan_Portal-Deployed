<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddColorCommentsToClassroomStudents extends Migration
{
    public function up()
    {
        Schema::table('classroom_students', function (Blueprint $table) {
            $table->string('color', 20)->nullable()->after('final_grade');
            $table->text('q1_comment')->nullable()->after('color');
            $table->text('q2_comment')->nullable()->after('q1_comment');
            $table->text('q3_comment')->nullable()->after('q2_comment');
            $table->text('overall_comment')->nullable()->after('q3_comment');
        });
    }

    public function down()
    {
        Schema::table('classroom_students', function (Blueprint $table) {
            $table->dropColumn(['color', 'q1_comment', 'q2_comment', 'q3_comment', 'overall_comment']);
        });
    }
}
