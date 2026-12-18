<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Three feed entries per seeded classroom: attendance taken (teachers only),
 * a new study material (everyone) and a learner's quiz submission (teacher +
 * that learner). Classrooms that already have activities are skipped.
 */
class ActivitySeeder extends Seeder
{
    use SeedsRows;

    public function run(): void
    {
        $days = $this->schoolDays(8);

        $classrooms = DB::table('classroom')->where('slug', 'like', 'seed-%')->orderBy('id')->get();

        foreach ($classrooms as $classroom) {
            if (DB::table('activities')->where('class_id', $classroom->id)->exists()) {
                continue;
            }

            $teacherUserId = DB::table('faculty')->where('id', $classroom->faculty_id)->value('user_id');
            $studentId     = DB::table('classroom_students')
                ->where('class_id', $classroom->id)
                ->orderBy('student_id')
                ->value('student_id');
            $student = $studentId ? DB::table('students')->find($studentId) : null;
            $quiz    = DB::table('classwork')->where('slug', "{$classroom->slug}-ww1")->first();
            $score   = ($quiz && $studentId)
                ? DB::table('classwork_scores')
                    ->where('classwork_id', $quiz->id)
                    ->where('student_id', $studentId)
                    ->value('score')
                : null;

            $rows = [
                [
                    'student_id'  => null,
                    'user_id'     => $teacherUserId,
                    'type'        => 'attendance',
                    'title'       => 'Attendance recorded',
                    'description' => 'Attendance was marked for ' . $days[2]->format('F j, Y') . '.',
                    'meta'        => ['date' => $days[2]->toDateString()],
                    'visible_to'  => ['faculty'],
                    'at'          => $days[2]->copy()->setTime(8, 30),
                ],
                [
                    'student_id'  => null,
                    'user_id'     => $teacherUserId,
                    'type'        => 'upload',
                    'title'       => 'New study material',
                    'description' => 'A reading guide was added to the class.',
                    'meta'        => ['file' => 'sample-guide.pdf'],
                    'visible_to'  => ['all'],
                    'at'          => $days[3]->copy()->setTime(10, 0),
                ],
            ];

            if ($student && $quiz) {
                $rows[] = [
                    'student_id'  => $studentId,
                    'user_id'     => $student->user_id,
                    'type'        => 'quiz',
                    'title'       => 'Quiz submitted',
                    'description' => "{$student->fname} {$student->lname} submitted Quiz 1.",
                    'meta'        => ['classwork_id' => $quiz->id, 'score' => $score],
                    'visible_to'  => ['faculty', "student:{$studentId}"],
                    'at'          => $days[5]->copy()->setTime(9, 15),
                ];
            }

            foreach ($rows as $row) {
                DB::table('activities')->insert([
                    'class_id'    => $classroom->id,
                    'student_id'  => $row['student_id'],
                    'is_read'     => 0,
                    'user_id'     => $row['user_id'],
                    'type'        => $row['type'],
                    'title'       => $row['title'],
                    'description' => $row['description'],
                    'meta'        => json_encode($row['meta']),
                    'visible_to'  => json_encode($row['visible_to']),
                    'created_at'  => $row['at'],
                    'updated_at'  => $row['at'],
                ]);
            }
        }
    }
}
