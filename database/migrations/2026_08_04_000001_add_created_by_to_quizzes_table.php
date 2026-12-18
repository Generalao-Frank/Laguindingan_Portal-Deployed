<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Quizzes are owned by the teacher who wrote them — QuizController scopes both
 * the list and the year filter to `created_by`, and Quiz::$fillable has always
 * carried the field, but the column itself was never created.
 *
 * Nullable so pre-existing rows (and any future system-generated quiz) stay
 * valid; the FK nulls out rather than deleting a teacher's quizzes with them.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quizzes', function (Blueprint $table) {
            $table->foreignId('created_by')
                ->nullable()
                ->after('id')
                ->constrained('users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('quizzes', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by');
        });
    }
};
