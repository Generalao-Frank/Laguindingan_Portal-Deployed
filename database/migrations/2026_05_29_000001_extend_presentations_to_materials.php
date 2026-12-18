<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class ExtendPresentationsToMaterials extends Migration
{
    public function up()
    {
        Schema::table('presentations', function (Blueprint $table) {
            if (!Schema::hasColumn('presentations', 'description')) {
                $table->text('description')->nullable()->after('title');
            }
            if (!Schema::hasColumn('presentations', 'material_type')) {
                $table->string('material_type', 32)
                    ->default('slides')
                    ->after('description');
            }
            if (!Schema::hasColumn('presentations', 'file_path')) {
                $table->string('file_path')->nullable()->after('link');
            }
            if (!Schema::hasColumn('presentations', 'file_name')) {
                $table->string('file_name')->nullable()->after('file_path');
            }
            if (!Schema::hasColumn('presentations', 'file_size')) {
                $table->unsignedBigInteger('file_size')->nullable()->after('file_name');
            }
            if (!Schema::hasColumn('presentations', 'file_type')) {
                $table->string('file_type', 64)->nullable()->after('file_size');
            }
            if (!Schema::hasColumn('presentations', 'download_count')) {
                $table->unsignedInteger('download_count')->default(0)->after('file_type');
            }
        });
    }

    public function down()
    {
        Schema::table('presentations', function (Blueprint $table) {
            $columns = [
                'description',
                'material_type',
                'file_path',
                'file_name',
                'file_size',
                'file_type',
                'download_count',
            ];

            foreach ($columns as $col) {
                if (Schema::hasColumn('presentations', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
}
