<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * `quizzes.config_id` was created NOT NULL with a foreign key to
 * `configuration_settings`, but nothing in the app ever sets it and that table
 * is empty — so every quiz insert died on the foreign key. The original
 * migration wrote `->references()->on()->nullable()->constrained()`, where
 * `nullable()` lands after the column is already defined and quietly does
 * nothing.
 *
 * Making it nullable is the smallest correct fix: no code reads config_id.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Drop the FK first — MySQL will not alter a column under a constraint.
        Schema::table('quizzes', function ($table) {
            $table->dropForeign('quizzes_config_id_foreign');
        });

        DB::statement('ALTER TABLE `quizzes` MODIFY `config_id` BIGINT UNSIGNED NULL');

        Schema::table('quizzes', function ($table) {
            $table->foreign('config_id')
                ->references('id')->on('configuration_settings')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('quizzes', function ($table) {
            $table->dropForeign('quizzes_config_id_foreign');
        });

        DB::statement('ALTER TABLE `quizzes` MODIFY `config_id` BIGINT UNSIGNED NOT NULL');

        Schema::table('quizzes', function ($table) {
            $table->foreign('config_id')
                ->references('id')->on('configuration_settings')
                ->cascadeOnDelete();
        });
    }
};
