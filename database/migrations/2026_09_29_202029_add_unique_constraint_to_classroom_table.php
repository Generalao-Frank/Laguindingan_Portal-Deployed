<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // MySQL: NULL values are not considered equal in unique indexes.
        // VIRTUAL instead of STORED — STORED is incompatible with the
        // ON DELETE SET NULL foreign key on section_id.
        DB::statement('
            ALTER TABLE classroom
            ADD COLUMN section_id_key BIGINT
            GENERATED ALWAYS AS (IFNULL(section_id, 0)) VIRTUAL
        ');

        Schema::table('classroom', function (Blueprint $table) {
            $table->unique(
                ['sy_id', 'faculty_id', 'subject_id', 'section_id_key', 'quarter'],
                'unique_classroom'
            );
        });
    }

    public function down(): void
    {
        Schema::table('classroom', function (Blueprint $table) {
            $table->dropUnique('unique_classroom');
        });

        DB::statement('ALTER TABLE classroom DROP COLUMN section_id_key');
    }
};