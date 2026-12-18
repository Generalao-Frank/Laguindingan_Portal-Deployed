<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateQuizzesTable extends Migration
{
    public function up()
    {
        Schema::create('quizzes', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->integer('time_limit')->nullable()->comment('In minutes');
            $table->boolean('is_published')->default(false);
            $table->timestamp('published_at')->nullable();
            $table->double('total_points');
            $table->foreignId('config_id')->references('id')->on('configuration_settings')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('subject_id')->references('id')->on('subjects')->nullable()->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down()
    {
        Schema::dropIfExists('quizzes');
    }
}