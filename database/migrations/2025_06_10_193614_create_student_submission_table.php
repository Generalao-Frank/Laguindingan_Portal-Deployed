<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateStudentSubmissionTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('student_submission', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classwork_id');
            $table->unsignedBigInteger('student_id')->nullable();
            $table->string('file_link', 100);
            $table->enum('type', ['link', 'file'])->nullable();
            $table->string('ext', 5);
            $table->foreign('classwork_id')->references('id')->on('classwork')->unsigned()->onDelete('cascade');
            $table->foreign('student_id')
                ->references('id')
                ->on('students')
                ->onDelete('cascade');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('studentSubmission');
    }
}
