<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * For every section with an adviser: two classrooms (English + Mathematics,
 * first quarter) taught by that adviser, with the section's learners enrolled,
 * three days of attendance, two attendance excuses, a grade-sheet token and
 * one study material.
 *
 * Seeded classrooms have slugs starting with "seed-"; later seeders use that
 * prefix to find them. A classroom that already exists for the same
 * year/teacher/subject/section/quarter under another slug is left untouched.
 */
class ClassroomSeeder extends Seeder
{
    use SeedsRows;

    private const SUBJECT_CODES = ['ENG', 'MATH'];

    public function run(): void
    {
        $sy = DB::table('school_year')->orderByDesc('default')->orderBy('id')->first();
        $subjects = DB::table('subjects')->whereIn('subject_code', self::SUBJECT_CODES)->get();
        $days = $this->schoolDays(3);

        $sections = DB::table('sections')
            ->where('sy_id', $sy->id)
            ->whereNotNull('adviser_id')
            ->orderBy('id')
            ->get();

        foreach ($sections as $section) {
            $level      = DB::table('grade_levels')->find($section->grade_level_id);
            $faculty    = DB::table('faculty')->find($section->adviser_id);
            $studentIds = DB::table('students')
                ->where('section_id', $section->id)
                ->orderBy('id')
                ->pluck('id')
                ->values()
                ->all();

            foreach ($subjects as $subject) {
                $classId = $this->makeClassroom($sy, $section, $level, $faculty, $subject);
                if (! $classId) {
                    continue;
                }

                $this->enroll($classId, $studentIds);
                $this->attendance($classId, $studentIds, $days);
                $this->excuses($classId, $studentIds, $days[2], $faculty->user_id);
                $this->gradeSheetToken($classId, $faculty->user_id);
                $this->studyMaterial($classId, $faculty->id, $subject->subject_name);
            }
        }
    }

    private function makeClassroom($sy, $section, $level, $faculty, $subject): ?int
    {
        $combo = [
            'sy_id'      => $sy->id,
            'faculty_id' => $faculty->id,
            'subject_id' => $subject->id,
            'section_id' => $section->id,
            'quarter'    => 'first',
        ];

        $slug = Str::slug("seed {$subject->subject_code} {$level->code} {$section->name} q1");

        $existing = DB::table('classroom')->where($combo)->first();
        if ($existing && $existing->slug !== $slug) {
            return null;
        }

        return $this->upsert('classroom', ['slug' => $slug], $combo + [
            'class_name' => "{$subject->subject_name} - {$level->name} {$section->name}",
            'status'     => 'active',
            'show_grade' => 'show',
        ]);
    }

    private function enroll(int $classId, array $studentIds): void
    {
        foreach ($studentIds as $studentId) {
            $this->upsert('classroom_students', ['class_id' => $classId, 'student_id' => $studentId]);
        }
    }

    /** Day 3 has one late, one absent and one excused learner; everyone else is present. */
    private function attendance(int $classId, array $studentIds, array $days): void
    {
        if (DB::table('attendance')->where('class_id', $classId)->exists()) {
            return;
        }

        $rows = [];
        foreach ($days as $d => $day) {
            foreach ($studentIds as $i => $studentId) {
                $status = 'present';
                if ($d === 2) {
                    $status = [5 => 'late', 6 => 'absent', 7 => 'excused'][$i] ?? 'present';
                }

                $rows[] = [
                    'class_id'   => $classId,
                    'student_id' => $studentId,
                    'date_time'  => $day->copy()->setTime(8, 0),
                    'quarter'    => 'first',
                    'status'     => $status,
                    'notes'      => $status === 'late' ? 'Arrived 15 minutes late.' : null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }
        }

        DB::table('attendance')->insert($rows);
    }

    private function excuses(int $classId, array $studentIds, Carbon $day, ?int $teacherUserId): void
    {
        $excuses = [
            6 => ['pending', 'Stomach ache; advised to rest at home.'],
            7 => ['approved', 'Medical appointment with a pediatrician.'],
        ];

        foreach ($excuses as $i => [$status, $reason]) {
            if (! isset($studentIds[$i])) {
                continue;
            }

            $approved = $status === 'approved';

            $this->upsert('attendance_excuses', [
                'class_id'        => $classId,
                'student_id'      => $studentIds[$i],
                'attendance_date' => $day->toDateString(),
            ], [
                'reason'      => $reason,
                'status'      => $status,
                'reviewed_by' => $approved ? $teacherUserId : null,
                'reviewed_at' => $approved ? $day->copy()->addDay()->setTime(9, 0) : null,
                'remarks'     => $approved ? 'Approved by the adviser.' : null,
            ]);
        }
    }

    private function gradeSheetToken(int $classId, ?int $teacherUserId): void
    {
        $this->upsert('grade_sheet_tokens', [
            'token' => hash('sha256', "grade-sheet-seed-{$classId}"),
        ], [
            'class_id'   => $classId,
            'expires_at' => now()->addDays(30),
            'created_by' => $teacherUserId ?? 1,
        ]);
    }

    /** The file itself is not created — upload a real one through the app to test downloads. */
    private function studyMaterial(int $classId, int $facultyId, string $subjectName): void
    {
        $this->upsert('study_materials', [
            'class_id' => $classId,
            'title'    => "Week 1 Reading Guide - {$subjectName}",
        ], [
            'faculty_id'  => $facultyId,
            'description' => 'Short guide to review before the first quiz.',
            'file_path'   => 'study_materials/sample-guide.pdf',
            'file_type'   => 'pdf',
            'file_name'   => 'sample-guide.pdf',
        ]);
    }
}
