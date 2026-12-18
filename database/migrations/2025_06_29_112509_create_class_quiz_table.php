<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateClassQuizTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('class_quiz', function (Blueprint $table) {
            $table->id();
            $table->enum('status', ['pending', 'approved-admin', 'done', 'cancelled'])
                ->default('pending');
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
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('class_quiz');
    }
}
