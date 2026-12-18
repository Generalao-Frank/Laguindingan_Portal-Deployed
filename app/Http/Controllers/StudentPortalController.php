<?php

namespace App\Http\Controllers;

use App\Models\AcademicRecordDetails;
use App\Models\AcademicRecords;
use App\Models\AttendanceExcuse;
use App\Models\Classroom;
use App\Models\ClassroomStudent;
use App\Models\Classwork;
use App\Models\ClassworkScores;
use App\Helpers\GradeHelper;
use App\Models\Students;
use Carbon\Carbon;
use Illuminate\Http\Request;

class StudentPortalController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    private function currentStudent()
    {
        $user = auth('api')->user();

        if (!$user || $user->role !== 'student') {
            return null;
        }

        return Students::where('user_id', $user->id)->first();
    }

    /**
     * GET /student/academic-record
     * The learner's grades across all enrolled classes, grouped by school
     * year + quarter. Official grades come from academic_record_details
     * (submitted by faculty); classes without a submitted record are
     * returned with status "pending".
     */
    public function academicRecord()
    {
        $student = $this->currentStudent();

        if (!$student) {
            return response()->json(['success' => false, 'message' => 'Student record not found.'], 404);
        }

        $enrollments = ClassroomStudent::where('student_id', $student->id)->pluck('class_id');

        $classrooms = Classroom::with(['subject', 'faculty', 'sy', 'section'])
            ->whereIn('id', $enrollments)
            ->get();

        $records = AcademicRecords::whereIn('class_id', $enrollments)->get()->keyBy('class_id');

        $details = AcademicRecordDetails::where('student_id', $student->id)
            ->whereIn('academic_records_id', $records->pluck('id'))
            ->get()
            ->keyBy('academic_records_id');

        $items = $classrooms->map(function ($classroom) use ($records, $details) {
            $record = $records->get($classroom->id);
            $detail = $record ? $details->get($record->id) : null;
            $isReleased = $record && $record->status === 'approved' && $detail;

            return [
                'class_id' => $classroom->id,
                'class_slug' => $classroom->slug,
                'class_name' => $classroom->class_name,
                'section' => $classroom->section?->name,
                'subject_code' => $classroom->subject->subject_code ?? null,
                'subject' => $classroom->subject->subject_name ?? null,
                'faculty' => trim(($classroom->faculty->fname ?? '') . ' ' . ($classroom->faculty->lname ?? '')),
                'sy_id' => $classroom->sy_id,
                'school_year' => isset($classroom->sy)
                    ? ($classroom->sy->year . '-' . $classroom->sy->year2)
                    : null,
                'quarter' => $classroom->quarter,
                'status' => $isReleased ? 'released' : 'pending',
                'q1_grade' => $isReleased ? $detail->q1_grade : null,
                'q2_grade' => $isReleased ? $detail->q2_grade : null,
                'q3_grade' => $isReleased ? $detail->q3_grade : null,
                'final_grade' => $isReleased ? $detail->final_grade : null,
                'descriptor' => $isReleased && $detail->final_grade !== null
                    ? GradeHelper::descriptor((int) $detail->final_grade)
                    : null,
                'remarks' => $isReleased ? $detail->remarks : null,
            ];
        });

        $grouped = $items
            ->groupBy(fn($item) => ($item['school_year'] ?? 'N/A'))
            ->map(function ($group, $sy) {
                $released = collect($group)->where('status', 'released');
                $grades = $released->pluck('final_grade')->filter(fn($g) => is_numeric($g));
                // The general average across learning areas, DepEd style.
                $average = $grades->count() ? (int) round($grades->avg()) : null;

                return [
                    'school_year' => $sy,
                    'average' => $average,
                    'descriptor' => GradeHelper::descriptor($average),
                    'subjects' => array_values($group instanceof \Illuminate\Support\Collection ? $group->toArray() : $group),
                ];
            })
            ->sortByDesc('school_year')
            ->values();

        return response()->json([
            'success' => true,
            'student' => [
                'id' => $student->id,
                'lrn' => $student->lrn,
                'name' => trim($student->fname . ' ' . $student->lname),
            ],
            'terms' => $grouped,
        ]);
    }

    /**
     * GET /student/due-work
     * Upcoming (due within the next 7 days) and missing (due date passed,
     * nothing turned in) published classwork across all enrolled classes.
     */
    public function dueWork()
    {
        $student = $this->currentStudent();

        if (!$student) {
            return response()->json(['success' => false, 'message' => 'Student record not found.'], 404);
        }

        $classIds = ClassroomStudent::where('student_id', $student->id)->pluck('class_id');
        $now = Carbon::now();

        $classworks = Classwork::with(['classroom.subject'])
            ->whereIn('class_id', $classIds)
            ->where('published', 1)
            ->whereNotNull('due_date')
            ->where('due_date', '>=', $now->copy()->subDays(30)) // missing window: last 30 days
            ->where('due_date', '<=', $now->copy()->addDays(7))
            ->orderBy('due_date')
            ->get();

        $scores = ClassworkScores::where('student_id', $student->id)
            ->whereIn('classwork_id', $classworks->pluck('id'))
            ->get()
            ->keyBy('classwork_id');

        $submittedStatuses = ['turned_in', 'graded'];

        $mapItem = function ($cw) use ($scores) {
            $score = $scores->get($cw->id);

            return [
                'classwork_id' => $cw->id,
                'classwork_slug' => $cw->slug,
                'title' => $cw->title,
                'type' => $cw->type,
                'due_date' => $cw->due_date,
                'points_possible' => $cw->points_possible,
                'class_id' => $cw->class_id,
                'class_slug' => $cw->classroom->slug ?? null,
                'class_name' => $cw->classroom->class_name ?? null,
                'subject' => $cw->classroom->subject->subject_name ?? null,
                'submission_status' => $score->status ?? 'assigned',
            ];
        };

        $isSubmitted = function ($cw) use ($scores, $submittedStatuses) {
            $score = $scores->get($cw->id);
            return $score && in_array($score->status, $submittedStatuses);
        };

        $upcoming = $classworks
            ->filter(fn($cw) => Carbon::parse($cw->due_date)->gte($now) && !$isSubmitted($cw))
            ->map($mapItem)
            ->values();

        $missing = $classworks
            ->filter(fn($cw) => Carbon::parse($cw->due_date)->lt($now) && !$isSubmitted($cw))
            ->map($mapItem)
            ->values();

        return response()->json([
            'success' => true,
            'upcoming' => $upcoming,
            'missing' => $missing,
        ]);
    }

    /**
     * GET /student/home-insights
     * Dashboard stats for the mobile home screen: per-class attendance rate
     * and average graded score, plus overall aggregates.
     */
    public function homeInsights()
    {
        $student = $this->currentStudent();

        if (!$student) {
            return response()->json(['success' => false, 'message' => 'Student record not found.'], 404);
        }

        $classIds = ClassroomStudent::where('student_id', $student->id)->pluck('class_id');

        $classrooms = Classroom::with(['subject:id,subject_name,subject_code'])
            ->whereIn('id', $classIds)
            ->where('status', 'active')
            ->get();

        $attendances = \App\Models\Attendance::whereIn('class_id', $classIds)->get();

        $classworks = Classwork::whereIn('class_id', $classIds)
            ->where('published', 1)
            ->get(['id', 'class_id', 'points_possible']);

        $scores = ClassworkScores::where('student_id', $student->id)
            ->whereIn('classwork_id', $classworks->pluck('id'))
            ->whereNotNull('score')
            ->get()
            ->keyBy('classwork_id');

        $perClass = $classrooms->map(function ($classroom) use ($attendances, $classworks, $scores, $student) {
            $classAtt = $attendances->where('class_id', $classroom->id);
            $sessions = $classAtt->map(fn($a) => explode(' ', $a->date_time)[0])->unique()->count();
            $attended = $classAtt
                ->filter(fn($a) => (int) $a->student_id === (int) $student->id
                    && in_array($a->status, ['present', 'late', 'excused']))
                ->map(fn($a) => explode(' ', $a->date_time)[0])
                ->unique()
                ->count();

            $pcts = $classworks->where('class_id', $classroom->id)
                ->map(function ($cw) use ($scores) {
                    $score = $scores->get($cw->id);
                    $possible = $cw->points_possible ?? 0;
                    return ($score && $possible > 0) ? min(1, $score->score / $possible) : null;
                })
                ->filter(fn($p) => $p !== null);

            return [
                'class_id' => $classroom->id,
                'class_slug' => $classroom->slug,
                'class_name' => $classroom->class_name,
                'subject_code' => $classroom->subject->subject_code ?? null,
                'sessions' => $sessions,
                'attended' => $attended,
                'attendance_rate' => $sessions > 0 ? round(100 * $attended / $sessions, 1) : null,
                'average_score_pct' => $pcts->count() ? round(100 * $pcts->avg(), 1) : null,
            ];
        })->values();

        $rates = $perClass->pluck('attendance_rate')->filter(fn($r) => $r !== null);
        $avgs = $perClass->pluck('average_score_pct')->filter(fn($r) => $r !== null);

        return response()->json([
            'success' => true,
            'overall' => [
                'classes' => $perClass->count(),
                'attendance_rate' => $rates->count() ? round($rates->avg(), 1) : null,
                'average_score_pct' => $avgs->count() ? round($avgs->avg(), 1) : null,
                'pending_excuses' => AttendanceExcuse::where('student_id', $student->id)
                    ->where('status', 'pending')
                    ->count(),
            ],
            'classes' => $perClass,
        ]);
    }

    /**
     * POST /student/attendance-excuses
     * Student files an excuse for an absence (reason + optional photo of a
     * medical certificate / excuse letter). Faculty is notified.
     */
    public function storeExcuse(Request $request)
    {
        $student = $this->currentStudent();

        if (!$student) {
            return response()->json(['success' => false, 'message' => 'Student record not found.'], 404);
        }

        $request->validate([
            'class_id' => 'required', // classroom slug
            'attendance_date' => 'required|date',
            'reason' => 'required|string|max:2000',
            'attachment' => 'nullable|file|mimes:jpg,jpeg,png,pdf|max:8192',
        ]);

        $classId = getClassId($request->class_id);
        $classroom = Classroom::with(['faculty'])->findOrFail($classId);

        $enrolled = ClassroomStudent::where('class_id', $classId)
            ->where('student_id', $student->id)
            ->exists();

        if (!$enrolled) {
            return response()->json(['success' => false, 'message' => 'You are not enrolled in this class.'], 403);
        }

        $existing = AttendanceExcuse::where('class_id', $classId)
            ->where('student_id', $student->id)
            ->whereDate('attendance_date', $request->attendance_date)
            ->first();

        if ($existing && $existing->status !== 'rejected') {
            return response()->json([
                'success' => false,
                'message' => 'An excuse for this date is already ' . $existing->status . '.',
            ], 422);
        }

        $path = null;
        if ($request->hasFile('attachment')) {
            $path = $request->file('attachment')->store('attendance-excuses', 'public');
        }

        $payload = [
            'reason' => $request->reason,
            'attachment' => $path ?? ($existing->attachment ?? null),
            'status' => 'pending',
            'reviewed_by' => null,
            'reviewed_at' => null,
            'remarks' => null,
        ];

        $excuse = $existing
            ? tap($existing)->update($payload)
            : AttendanceExcuse::create($payload + [
                'class_id' => $classId,
                'student_id' => $student->id,
                'attendance_date' => $request->attendance_date,
            ]);

        // Notify the class's faculty
        $facultyUserId = $classroom->faculty->user_id ?? null;
        if ($facultyUserId) {
            $studentName = trim($student->fname . ' ' . $student->lname);
            $user = auth('api')->user();

        }


        return response()->json(['success' => true, 'excuse' => $excuse]);
    }

    /**
     * GET /student/attendance-excuses?class_id={slug?}
     * The student's filed excuses, optionally filtered by class.
     */
    public function myExcuses(Request $request)
    {
        $student = $this->currentStudent();

        if (!$student) {
            return response()->json(['success' => false, 'message' => 'Student record not found.'], 404);
        }

        $query = AttendanceExcuse::with(['classroom:id,slug,class_name'])
            ->where('student_id', $student->id)
            ->orderBy('attendance_date', 'desc');

        if ($request->filled('class_id')) {
            $query->where('class_id', getClassId($request->class_id));
        }

        return response()->json(['success' => true, 'excuses' => $query->get()]);
    }
}
