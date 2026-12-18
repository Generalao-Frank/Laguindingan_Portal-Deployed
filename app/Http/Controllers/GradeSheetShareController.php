<?php

namespace App\Http\Controllers;

use App\Models\Classroom;
use App\Models\Classwork;
use App\Models\ClassroomStudent;
use App\Models\Students;
use App\Models\GradeSheetToken;
use App\Models\Faculties;
use Illuminate\Http\Request;

class GradeSheetShareController extends Controller
{
    /** POST /api/faculties/grade-sheet/share/{classId} — generate a share token */
    public function generate(Request $request, $classId)
    {
        $request->validate(['expires_in' => 'required|integer|in:1,7,30']);

        $user    = auth('api')->user();
        $faculty = Faculties::where('user_id', $user->id)->first();

        if (!$faculty) {
            return response()->json(['message' => 'Faculty record not found.'], 403);
        }

        $classroom = Classroom::findOrFail($classId);

        if ((int) $classroom->faculty_id !== (int) $faculty->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        // Replace any existing token for this classroom
        GradeSheetToken::where('class_id', $classId)->delete();

        $token = GradeSheetToken::create([
            'class_id'   => $classId,
            'token'      => bin2hex(random_bytes(32)),
            'expires_at' => now()->addDays($request->expires_in),
            'created_by' => $user->id,
        ]);

        return response()->json([
            'token'      => $token->token,
            'expires_at' => $token->expires_at->toISOString(),
        ]);
    }

    /** GET /api/grade-sheet/public/{token} — no auth, return grade data */
    public function view($token)
    {
        $record = GradeSheetToken::where('token', $token)->first();

        if (!$record) {
            return response()->json(['message' => 'Link not found.'], 404);
        }

        if ($record->isExpired()) {
            return response()->json(['message' => 'This link has expired.'], 410);
        }

        $classId   = $record->class_id;
        $classroom = Classroom::with(['subject', 'faculty', 'sy'])->findOrFail($classId);

        $gradeData = $this->getGradeData($classId, $classroom);

        return response()->json([
            'classroom'  => $classroom,
            'expires_at' => $record->expires_at->toISOString(),
            'grades'     => $gradeData,
        ]);
    }

    /**
     * The shared class record: one row per learner with all three quarterly
     * grades and the final grade, computed exactly as the teacher's own view.
     */
    private function getGradeData($classId, Classroom $classroom)
    {
        $classworkByQuarter = [];

        foreach (Classwork::getQuarters() as $quarter) {
            foreach (Classwork::getTypes() as $type) {
                $classworkByQuarter[$quarter][$type] = Classwork::where('class_id', $classId)
                    ->where('type', $type)
                    ->where('quarter', $quarter)
                    ->where('published', 1)
                    ->orderBy('created_at')
                    ->with('scores')
                    ->get();
            }
        }

        $students = ClassroomStudent::with('student')
            ->where('class_id', $classId)
            ->orderBy(
                Students::select('lname')
                    ->whereColumn('students.id', 'classroom_students.student_id')
                    ->limit(1),
                'asc'
            )->get();

        $studentWithGrades = (new ClassroomController())
            ->generateStudentData($students, $classworkByQuarter, $classroom);

        return collect($studentWithGrades)->map(fn($g) => [
            'student_id'   => $g['sid'] ?? null,
            'student_name' => $g['studentName'] ?? '',
            'q1_grade'     => $g['q1GradeScore'],
            'q2_grade'     => $g['q2GradeScore'],
            'q3_grade'     => $g['q3GradeScore'],
            'final_grade'  => $g['finalGradeScore'],
            'descriptor'   => $g['descriptor'],
            'remark'       => $g['remarks'] ?: null,
        ])->values()->toArray();
    }
}
