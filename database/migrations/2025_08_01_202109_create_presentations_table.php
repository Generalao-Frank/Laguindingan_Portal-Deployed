<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreatePresentationsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('presentations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->references('id')->on('classroom')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('topic_id')->references('id')->on('classwork_topics')->nullable()->constrained()->onDelete('cascade');
            $table->string('title')->nullable();
            $table->text('link')->nullable();
            $table->enum('status', ['visible', 'invisible'])
                ->default('visible');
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
        Schema::dropIfExists('presentations');
    }
}
