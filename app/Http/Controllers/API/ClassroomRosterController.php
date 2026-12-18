<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Classroom;
use App\Models\ClassroomStudent;
use App\Models\Students;
use App\Services\ClassroomRoster;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Admin-only class rosters.
 *
 * Creating a class and filling it are two deliberate steps: admin creates the
 * classroom, then assigns learners to it here. Faculty never edit a roster.
 */
class ClassroomRosterController extends Controller
{
    /**
     * Candidate learners for a class, plus who is already enrolled.
     *
     * scope=grade   (default) every learner in the class's grade level
     * scope=section only the class's own section
     * scope=all     every learner in the school
     */
    public function index(Request $request, $classId)
    {
        $classroom = Classroom::with(['section.gradeLevel', 'subject'])->findOrFail($classId);

        $scope    = $request->input('scope', 'grade');
        $keywords = trim((string) $request->input('keywords', ''));

        $query = Students::with(['user:id,email,image', 'gradeLevel:id,name', 'section:id,name']);

        if ($scope === 'section' && $classroom->section_id) {
            $query->where('section_id', $classroom->section_id);
        } elseif ($scope === 'grade' && $classroom->section?->grade_level_id) {
            $query->where('grade_level_id', $classroom->section->grade_level_id);
        }

        if ($keywords !== '') {
            $query->where(function ($q) use ($keywords) {
                $q->whereRaw("CONCAT_WS(' ', fname, mname, lname) LIKE ?", ["%{$keywords}%"])
                    ->orWhere('lrn', 'like', "%{$keywords}%");
            });
        }

        // Enrolment rows carry final grades and quarter comments — flag the ones
        // that hold data so the UI can warn before admin un-assigns them.
        $enrolled = ClassroomStudent::where('class_id', $classroom->id)
            ->get(['student_id', 'final_grade', 'q1_comment', 'q2_comment', 'q3_comment', 'overall_comment'])
            ->keyBy('student_id');

        $students = $query
            ->orderBy('lname')->orderBy('fname')
            ->get()
            ->map(function ($s) use ($enrolled) {
                $row = $enrolled->get($s->id);

                return [
                    'id'          => $s->id,
                    'name'        => trim("{$s->lname}, {$s->fname} " . ($s->mname ?? '')),
                    'lrn'         => $s->lrn,
                    'email'       => $s->user?->email,
                    'image'       => $s->user?->image,
                    'grade_level' => $s->gradeLevel?->name,
                    'section'     => $s->section?->name,
                    'section_id'  => $s->section_id,
                    'enrolled'    => (bool) $row,
                    'has_grades'  => (bool) $row && (
                        $row->final_grade !== null
                        || $row->q1_comment || $row->q2_comment
                        || $row->q3_comment || $row->overall_comment
                    ),
                ];
            })
            ->values();

        return response()->json([
            'classroom' => [
                'id'          => $classroom->id,
                'class_name'  => $classroom->class_name,
                'slug'        => $classroom->slug,
                'subject'     => $classroom->subject?->subject_name,
                'section'     => $classroom->section?->name,
                'section_id'  => $classroom->section_id,
                'grade_level' => $classroom->section?->gradeLevel?->name,
            ],
            'enrolled_count' => $enrolled->count(),
            'students'       => $students,
        ]);
    }

    /**
     * Replace the roster with the submitted learner list.
     *
     * Learners that are already enrolled keep their existing row — and with it
     * their grades — so re-saving the same roster is a no-op.
     */
    public function store(Request $request, $classId)
    {
        $classroom = Classroom::findOrFail($classId);

        $data = $request->validate([
            'student_ids'   => 'present|array',
            'student_ids.*' => 'integer|exists:students,id',
        ]);

        $wanted  = collect($data['student_ids'])->unique();
        $current = ClassroomStudent::where('class_id', $classroom->id)->pluck('student_id');

        $toAdd    = $wanted->diff($current);
        $toRemove = $current->diff($wanted);

        DB::beginTransaction();
        try {
            if ($toAdd->isNotEmpty()) {
                $now = now();
                ClassroomStudent::insert($toAdd->map(fn($id) => [
                    'class_id'   => $classroom->id,
                    'student_id' => $id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all());
            }

            if ($toRemove->isNotEmpty()) {
                ClassroomStudent::where('class_id', $classroom->id)
                    ->whereIn('student_id', $toRemove)
                    ->delete();
            }

            DB::commit();
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }

        return response()->json([
            'success'  => true,
            'message'  => 'Roster updated',
            'added'    => $toAdd->count(),
            'removed'  => $toRemove->count(),
            'enrolled' => $wanted->count(),
        ]);
    }

    /** One-click "assign the whole section" — adds only, never removes. */
    public function enrollSection($classId)
    {
        $classroom = Classroom::findOrFail($classId);

        if (!$classroom->section_id) {
            return response()->json([
                'success' => false,
                'message' => 'This class has no section assigned.',
            ], 422);
        }

        $added = ClassroomRoster::syncClassroom($classroom);

        return response()->json([
            'success'  => true,
            'message'  => "Added {$added} learner(s) from the section",
            'added'    => $added,
            'enrolled' => ClassroomStudent::where('class_id', $classroom->id)->count(),
        ]);
    }
}
