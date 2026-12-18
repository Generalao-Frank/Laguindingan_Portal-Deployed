<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateActivitiesTable extends Migration
{
    public function up()
    {
        Schema::create('activities', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id')->nullable();
            $table->unsignedBigInteger('student_id')->nullable();
            $table->unsignedBigInteger('user_id')->nullable(); // actor

            // submit | message | quiz | group | attendance | upload | ...
            $table->string('type', 50)->default('general');
            $table->string('title');
            $table->text('description')->nullable();

            // arbitrary payload (classwork_id, score, link, etc.)
            $table->json('meta')->nullable();

            // who can view this activity:
            //   e.g. ["faculty"]  ["faculty","student"]  ["student:14"]  ["all"]
            $table->json('visible_to')->nullable();

            $table->timestamps();

            $table->index(['class_id', 'created_at']);
            $table->index(['student_id', 'created_at']);
            $table->index('type');

            $table->foreign('student_id')->references('id')->on('students');
$table->foreign('user_id')->references('id')->on('users');
        });
    }

    public function down()
    {
        Schema::dropIfExists('activities');
    }
}
