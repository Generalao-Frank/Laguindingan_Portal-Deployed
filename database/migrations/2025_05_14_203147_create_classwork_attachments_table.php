<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateClassworkAttachmentsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('classwork_attachments', function (Blueprint $table) {
            $table->id();
             $table->unsignedBigInteger('classwork_id');
            $table->string('file_link',100);
            $table->string('ext',5);
            $table->foreign('classwork_id')->references('id')->on('classwork')->unsigned()->onDelete('cascade');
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
        Schema::dropIfExists('classwork_attachments');
    }
}
