<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('groupings', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classroom_id');
            $table->string('name');
            $table->text('description')->nullable();
            $table->timestamps();

            $table->foreign('classroom_id')
                ->references('id')
                ->on('classroom')
                ->onDelete('cascade');
        });

        Schema::create('grouping_members', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('grouping_id');
            $table->unsignedBigInteger('classroom_student_id');
            $table->string('role')->default('No Role');
            $table->timestamps();

            $table->foreign('grouping_id')
                ->references('id')
                ->on('groupings')
                ->onDelete('cascade');

            $table->foreign('classroom_student_id')
                ->references('id')
                ->on('classroom_students')
                ->onDelete('cascade');

            $table->unique(['grouping_id', 'classroom_student_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('grouping_members');
        Schema::dropIfExists('groupings');
    }
};
