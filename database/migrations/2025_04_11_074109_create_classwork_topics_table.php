<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateClassworkTopicsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('classwork_topics', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id'); // Which classroom this topic belongs to
            $table->string('name'); // Topic title (e.g., "Unit 1: Algebra Basics")
            $table->text('description')->nullable(); // Optional description
            $table->unsignedInteger('order')->default(0); // For sorting topics
            $table->timestamps();
            $table->softDeletes(); // Allow archiving topics without losing data
            $table->boolean('published')->default(false);
        
            // Foreign keys
            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');

        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('classwork_topics');
    }
}
