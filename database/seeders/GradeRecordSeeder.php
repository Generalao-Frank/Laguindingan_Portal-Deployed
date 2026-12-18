<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Turns the seeded classwork scores into first-quarter grades the way the DepEd
 * class record does:
 *
 *   initial grade = Σ (component % × component weight)      → 0–100
 *   quarterly grade = transmuted to the 60–100 scale
 *
 * Weights come from the classroom, falling back to the subject. The result is
 * written to `academic_records` / `academic_record_details` (alternating
 * approved / pending so both states exist) and mirrored onto
 * `classroom_students` (final grade, colour and quarter comment).
 */
class GradeRecordSeeder extends Seeder
{
    use SeedsRows;

    public function run(): void
    {
        $classrooms = DB::table('classroom')->where('slug', 'like', 'seed-%')->orderBy('id')->get();

        foreach ($classrooms as $n => $classroom) {
            $subject = DB::table('subjects')->find($classroom->subject_id);
            $works   = DB::table('classwork')
                ->where('class_id', $classroom->id)
                ->where('quarter', 'first')
                ->get();

            if ($works->isEmpty()) {
                continue;
            }

            $weights = [
                'written-work'         => $classroom->ww_weight ?? $subject->ww_weight,
                'performance-task'     => $classroom->pt_weight ?? $subject->pt_weight,
                'quarterly-assessment' => $classroom->qa_weight ?? $subject->qa_weight,
            ];

            $worksById = $works->keyBy('id');
            $max = [];
            foreach ($works as $work) {
                $max[$work->type] = ($max[$work->type] ?? 0) + $work->points_possible;
            }

            $scores = DB::table('classwork_scores')
                ->whereIn('classwork_id', $works->pluck('id'))
                ->get()
                ->groupBy('student_id');

            $recordId = $this->upsert('academic_records', [
                'class_id' => $classroom->id,
                'quarter'  => 'first',
            ], [
                'status' => $n % 2 === 0 ? 'approved' : 'pending',
            ]);

            $studentIds = DB::table('classroom_students')
                ->where('class_id', $classroom->id)
                ->orderBy('student_id')
                ->pluck('student_id');

            foreach ($studentIds as $studentId) {
                $got = [];
                foreach ($scores->get($studentId, collect()) as $score) {
                    $type = $worksById[$score->classwork_id]->type;
                    $got[$type] = ($got[$type] ?? 0) + (float) $score->score;
                }

                $initial = 0;
                foreach ($weights as $type => $weight) {
                    if (($max[$type] ?? 0) > 0) {
                        $initial += (($got[$type] ?? 0) / $max[$type]) * $weight;
                    }
                }

                $grade = $this->transmute($initial);

                $this->upsert('academic_record_details', [
                    'academic_records_id' => $recordId,
                    'student_id'          => $studentId,
                ], [
                    'q1_grade'    => $grade,
                    'final_grade' => $grade, // average of the quarters graded so far
                    'remarks'     => $grade >= 75 ? 'Passed' : 'Failed',
                ]);

                DB::table('classroom_students')
                    ->where('class_id', $classroom->id)
                    ->where('student_id', $studentId)
                    ->update([
                        'final_grade' => (int) round($grade),
                        'color'       => $grade >= 85 ? 'green' : ($grade >= 75 ? 'yellow' : 'red'),
                        'q1_comment'  => $this->comment($grade),
                        'updated_at'  => now(),
                    ]);
            }
        }
    }

    /** Linear approximation of the DepEd transmutation table: 60 → 75, 100 → 100, 0 → 60. */
    private function transmute(float $initial): float
    {
        $grade = $initial >= 60
            ? 75 + ($initial - 60) * (25 / 40)
            : 60 + $initial * (15 / 60);

        return round(min(100, max(60, $grade)), 2);
    }

    private function comment(float $grade): string
    {
        if ($grade >= 90) {
            return 'Outstanding performance this quarter.';
        }
        if ($grade >= 85) {
            return 'Very good work. Keep it up!';
        }
        if ($grade >= 75) {
            return 'Satisfactory. Review lessons regularly.';
        }

        return 'Needs improvement. Please see the teacher for support.';
    }
}
