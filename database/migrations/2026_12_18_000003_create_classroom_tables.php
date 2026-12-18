<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Classrooms and everything attached to them: enrolment, attendance,
 * excuses, grade-sheet tokens, academic records, study materials, activity feed.
 *
 * A classroom = one learning area taught to one section for a school year.
 * Weights are nullable → fall back to the subject's DepEd defaults.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('classroom', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('sy_id');
            $table->unsignedBigInteger('faculty_id');
            $table->unsignedBigInteger('subject_id');
            $table->unsignedBigInteger('section_id')->nullable();
            $table->string('slug')->unique();
            $table->string('class_name');
            $table->enum('quarter', ['first', 'second', 'third'])->default('first');
            $table->enum('status', ['active', 'lock'])->default('active');
            $table->enum('show_grade', ['hide', 'show'])->default('hide');
            $table->string('hero_image', 100)->nullable();
            $table->unsignedTinyInteger('ww_weight')->nullable();
            $table->unsignedTinyInteger('pt_weight')->nullable();
            $table->unsignedTinyInteger('qa_weight')->nullable();
            $table->timestamps();

            // MySQL treats NULLs as distinct in unique indexes, so uniqueness runs on
            // a VIRTUAL column (STORED clashes with the ON DELETE SET NULL FK on section_id).
            $table->bigInteger('section_id_key')->virtualAs('IFNULL(section_id, 0)');

            $table->foreign('faculty_id')->references('id')->on('faculty')->onDelete('cascade');
            $table->foreign('sy_id')->references('id')->on('school_year')->onDelete('cascade');
            $table->foreign('subject_id')->references('id')->on('subjects')->onDelete('cascade');
            $table->foreign('section_id')->references('id')->on('sections')->onDelete('set null');

            $table->unique(['sy_id', 'faculty_id', 'subject_id', 'section_id_key', 'quarter'], 'unique_classroom');
        });

        Schema::create('classroom_students', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id')->nullable();
            $table->unsignedBigInteger('student_id')->nullable();
            $table->unsignedSmallInteger('final_grade')->nullable();
            $table->string('color', 20)->nullable();
            $table->text('q1_comment')->nullable();
            $table->text('q2_comment')->nullable();
            $table->text('q3_comment')->nullable();
            $table->text('overall_comment')->nullable();
            $table->timestamps();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
            $table->unique(['class_id', 'student_id']);
        });

        // Monitoring only — not part of the DepEd quarterly grade computation.
        Schema::create('attendance', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id')->nullable();
            $table->unsignedBigInteger('student_id')->nullable();
            $table->dateTime('date_time');
            $table->enum('quarter', ['first', 'second', 'third'])->default('first');
            $table->enum('status', ['present', 'late', 'absent', 'excused'])->default('present');
            $table->string('notes', 200)->nullable();
            $table->timestamps();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
        });

        Schema::create('attendance_excuses', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id')->index();
            $table->unsignedBigInteger('student_id')->index();
            $table->date('attendance_date');
            $table->text('reason');
            $table->string('attachment')->nullable();
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending')->index();
            $table->unsignedBigInteger('reviewed_by')->nullable(); // users.id of the reviewer
            $table->timestamp('reviewed_at')->nullable();
            $table->string('remarks', 500)->nullable();
            $table->timestamps();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
            $table->unique(['class_id', 'student_id', 'attendance_date']);
        });

        Schema::create('grade_sheet_tokens', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id');
            $table->string('token', 64)->unique();
            $table->timestamp('expires_at');
            $table->unsignedBigInteger('created_by'); // faculty user_id
            $table->timestamps();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
        });

        // One submitted record per classroom per quarter.
        Schema::create('academic_records', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id')->nullable();
            $table->string('quarter');
            $table->enum('status', ['pending', 'approved', 'declined'])->default('pending');
            $table->timestamps();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            $table->unique(['class_id', 'quarter'], 'academic_records_class_id_quarter_unique');
        });

        // DepEd quarterly grades, 60–100 transmuted scale. final_grade = average of the quarters.
        Schema::create('academic_record_details', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('academic_records_id')->nullable();
            $table->unsignedBigInteger('student_id')->nullable();
            $table->decimal('q1_grade', 5, 2)->nullable();
            $table->decimal('q2_grade', 5, 2)->nullable();
            $table->decimal('q3_grade', 5, 2)->nullable();
            $table->decimal('final_grade', 5, 2)->nullable();
            $table->string('remarks', 30)->nullable();   // Passed / Failed
            $table->timestamps();

            $table->foreign('academic_records_id')->references('id')->on('academic_records')->onDelete('cascade');
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
        });

        Schema::create('study_materials', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id');
            $table->unsignedBigInteger('faculty_id'); // uploader
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('file_path');
            $table->string('file_type');  // pdf, docx, txt, png, jpg
            $table->string('file_name');  // original file name
            $table->timestamps();

            $table->foreign('class_id')->references('id')->on('classroom')->onDelete('cascade');
            $table->foreign('faculty_id')->references('id')->on('faculty')->onDelete('cascade');
        });

        Schema::create('activities', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('class_id')->nullable();
            $table->unsignedBigInteger('student_id')->nullable();
            $table->boolean('is_read')->default(false);
            $table->unsignedBigInteger('user_id')->nullable(); // actor

            // submit | message | quiz | group | attendance | upload | ...
            $table->string('type', 50)->default('general');
            $table->string('title');
            $table->text('description')->nullable();
            $table->json('meta')->nullable();       // classwork_id, score, link, etc.
            $table->json('visible_to')->nullable(); // ["faculty"] ["student:14"] ["all"] …
            $table->timestamps();

            $table->index(['class_id', 'created_at']);
            $table->index(['student_id', 'created_at']);
            $table->index('type');

            $table->foreign('student_id')->references('id')->on('students');
            $table->foreign('user_id')->references('id')->on('users');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activities');
        Schema::dropIfExists('study_materials');
        Schema::dropIfExists('academic_record_details');
        Schema::dropIfExists('academic_records');
        Schema::dropIfExists('grade_sheet_tokens');
        Schema::dropIfExists('attendance_excuses');
        Schema::dropIfExists('attendance');
        Schema::dropIfExists('classroom_students');
        Schema::dropIfExists('classroom');
    }
};
