<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('study_materials', function (Blueprint $table) {
            $table->id();
            
            // Naka-kabit sa 'classroom' table mo (e.g., English Grade 2 - Section A)
            $table->unsignedBigInteger('class_id');
            
            // Sino ang teacher na nag-upload
            $table->unsignedBigInteger('faculty_id');
            
            $table->string('title');
            $table->text('description')->nullable();
            
            // File details
            $table->string('file_path');
            $table->string('file_type'); // pdf, docx, txt, png, jpg
            $table->string('file_name'); // Original file name
            
            $table->timestamps();

            // FOREIGN KEYS
            // Kapag binura ang classroom, mabubura din ang mga materials
            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            
            // Kapag binura ang faculty/teacher, mabubura din ang materials niya
            $table->foreign('faculty_id')->references('id')->on('faculty')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('study_materials');
    }
};