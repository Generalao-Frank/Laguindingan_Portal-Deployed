<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('students', function (Blueprint $table) {
            // ✅ nullable + unique. Ang button ang mo-generate, dili ang migration.
            $table->string('roll_number', 10)->nullable()->unique()->after('lrn');
        });
    }

    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->dropColumn('roll_number');
        });
    }
};