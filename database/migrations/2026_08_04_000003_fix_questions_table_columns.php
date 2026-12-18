<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Reconciles `questions` with what the app actually writes.
 *
 *  - `points` is collected by the question editor and listed in Question::
 *    $fillable, but the column was never created — every insert died with
 *    "Unknown column 'points'".
 *  - `question_image` was NOT NULL while the controller writes null whenever
 *    no file is attached. Questions carry no image at all now, so it becomes
 *    nullable rather than forcing an empty string.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            if (!Schema::hasColumn('questions', 'points')) {
                $table->unsignedSmallInteger('points')->default(1)->after('difficulty');
            }
        });

        Schema::table('questions', function (Blueprint $table) {
            $table->string('question_image')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            $table->dropColumn('points');
        });
    }
};
