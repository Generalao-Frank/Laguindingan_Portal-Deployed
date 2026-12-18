<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * One-to-one thread between a teacher and a learner about a single classwork —
 * the private note attached to a returned submission. Separate from the public
 * `class_comments`.
 *
 * The table name is singular because ClassworkPrivateMessage::$table says so.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('classwork_private_message')) {
            return;
        }

        Schema::create('classwork_private_message', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('classwork_id');
            $table->unsignedBigInteger('student_id');
            $table->unsignedBigInteger('faculty_id')->nullable();
            $table->unsignedBigInteger('sender_id'); // users.id of whoever wrote the message
            $table->text('message');
            $table->boolean('is_read')->default(false);
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->foreign('classwork_id')->references('id')->on('classwork')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
            $table->foreign('faculty_id')->references('id')->on('faculty')->onDelete('set null');
            $table->foreign('sender_id')->references('id')->on('users')->onDelete('cascade');

            $table->index(['classwork_id', 'student_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('classwork_private_message');
    }
};
