<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

class AddQuarterToAcademicRecordsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        // STEP 1: Drop ang foreign key muna
        Schema::table('academic_records', function (Blueprint $table) {
            $table->dropForeign('academic_records_class_id_foreign');
        });

        // STEP 2: Drop ang lumang unique constraint
        Schema::table('academic_records', function (Blueprint $table) {
            $table->dropUnique('academic_records_class_id_unique');
        });

        // STEP 3: Add quarter column (nullable muna)
        Schema::table('academic_records', function (Blueprint $table) {
            $table->string('quarter')->nullable()->after('class_id');
        });

        // STEP 4: Fill existing rows with quarter from classroom
        DB::statement("
            UPDATE academic_records ar
            INNER JOIN classroom c ON c.id = ar.class_id
            SET ar.quarter = c.quarter
            WHERE ar.quarter IS NULL OR ar.quarter = ''
        ");

        // STEP 5: Make quarter NOT NULL
        Schema::table('academic_records', function (Blueprint $table) {
            $table->string('quarter')->nullable(false)->change();
        });

        // STEP 6: Add composite unique (class_id + quarter)
        Schema::table('academic_records', function (Blueprint $table) {
            $table->unique(
                ['class_id', 'quarter'],
                'academic_records_class_id_quarter_unique'
            );
        });

        // STEP 7: Add back foreign key
        Schema::table('academic_records', function (Blueprint $table) {
            $table->foreign('class_id')
                  ->references('id')
                  ->on('classroom')
                  ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('academic_records', function (Blueprint $table) {
            $table->dropForeign('academic_records_class_id_foreign');
            $table->dropUnique('academic_records_class_id_quarter_unique');
            $table->dropColumn('quarter');
        });

        Schema::table('academic_records', function (Blueprint $table) {
            $table->unique('class_id');
            $table->foreign('class_id')
                  ->references('id')
                  ->on('classroom')
                  ->onDelete('cascade');
        });
    }
}