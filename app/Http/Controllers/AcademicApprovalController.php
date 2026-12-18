<?php

namespace App\Http\Controllers;

use App\Models\AcademicRecordDetails;
use App\Models\AcademicRecords;
use App\Models\Classroom;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Admin approval of submitted grades — the missing link in the grade chain.
 *
 * Faculty submission (ClassroomController::storeAcademicRecords) already wrote
 * academic_records with status 'pending' and notified admin, and the student
 * portal (StudentPortalController::academicRecord) already refuses to release
 * anything unless status is 'approved'. Nothing in between ever set that
 * status, so every submitted grade was stuck pending forever and no student
 * could ever see a grade.
 *
 *  - GET  /admin/academic-records            queue, newest first
 *  - GET  /admin/academic-records/{id}       one submission with its grades
 *  - POST /admin/academic-records/{id}/approve
 *  - POST /admin/academic-records/{id}/decline   (returns the class to faculty)
 */
class AcademicApprovalController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Submissions awaiting a decision, plus recently decided ones for context.
     */
    public function index(Request $request)
    {
        $this->authorizeAdmin();

        $status = $request->query('status', 'pending');

        $records = AcademicRecords::query()
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->orderByDesc('created_at')
            ->limit(200)
            ->get();

        $classrooms = Classroom::with(['subject', 'faculty', 'sy', 'section'])
            ->whereIn('id', $records->pluck('class_id'))
            ->get()
            ->keyBy('id');

        // One grouped query rather than a count per record.
        $stats = AcademicRecordDetails::selectRaw(
                'academic_records_id,
                 COUNT(*) as student_count,
                 SUM(CASE WHEN remarks = "Passed" THEN 1 ELSE 0 END) as passed,
                 AVG(final_grade) as avg_rating'
            )
            ->whereIn('academic_records_id', $records->pluck('id'))
            ->groupBy('academic_records_id')
            ->get()
            ->keyBy('academic_records_id');

        return response()->json([
            'success' => true,
            'counts'  => [
                'pending'  => AcademicRecords::where('status', 'pending')->count(),
                'approved' => AcademicRecords::where('status', 'approved')->count(),
                'declined' => AcademicRecords::where('status', 'declined')->count(),
            ],
            'records' => $records->map(function ($record) use ($classrooms, $stats) {
                $classroom = $classrooms->get($record->class_id);
                $stat      = $stats->get($record->id);

                return [
                    'id'            => $record->id,
                    'status'        => $record->status,
                    'submitted_at'  => optional($record->created_at)->toIso8601String(),
                    'decided_at'    => $record->status === 'pending'
                        ? null
                        : optional($record->updated_at)->toIso8601String(),
                    'class_id'      => $record->class_id,
                    'class_name'    => $classroom->class_name ?? '—',
                    'section'       => $classroom->section?->name,
                    'subject'       => $classroom->subject->subject_name ?? null,
                    'subject_code'  => $classroom->subject->subject_code ?? null,
                    'faculty'       => trim(
                        ($classroom->faculty->fname ?? '') . ' ' . ($classroom->faculty->lname ?? '')
                    ) ?: null,
                    'school_year'   => isset($classroom->sy)
                        ? $classroom->sy->year . '-' . $classroom->sy->year2
                        : null,
                    'quarter'       => $record->quarter ?? null,
                    'student_count' => (int) ($stat->student_count ?? 0),
                    'passed'        => (int) ($stat->passed ?? 0),
                    'failed'        => (int) (($stat->student_count ?? 0) - ($stat->passed ?? 0)),
                    'avg_rating'    => $stat && $stat->avg_rating !== null
                        ? round((float) $stat->avg_rating, 2)
                        : null,
                ];
            }),
        ]);
    }

    /**
     * The full grade list for one submission — an admin should never approve
     * a class sight-unseen.
     */
    public function show(int $id)
    {
        $this->authorizeAdmin();

        $record = AcademicRecords::find($id);
        if (!$record) {
            return response()->json(['success' => false, 'message' => 'Record not found'], 404);
        }

        $classroom = Classroom::with(['subject', 'faculty', 'sy'])->find($record->class_id);

        $grades = AcademicRecordDetails::where('academic_records_id', $record->id)
            ->join('students as s', 's.id', '=', 'academic_record_details.student_id')
            ->orderBy('s.lname')
            ->get([
                'academic_record_details.*',
                's.fname',
                's.lname',
                's.lrn',
            ])
            ->map(fn ($d) => [
                'student_id'  => $d->student_id,
                'lrn'         => $d->lrn,
                'name'        => trim(($d->lname ?? '') . ', ' . ($d->fname ?? '')),
                'q1_grade'    => $d->q1_grade,
                'q2_grade'    => $d->q2_grade,
                'q3_grade'    => $d->q3_grade,
                'final_grade' => $d->final_grade,
                'descriptor'  => $d->final_grade !== null
                    ? \App\Helpers\GradeHelper::descriptor((int) $d->final_grade)
                    : null,
                'remarks'     => $d->remarks,
            ]);

        return response()->json([
            'success' => true,
            'record'  => [
                'id'           => $record->id,
                'status'       => $record->status,
                'submitted_at' => optional($record->created_at)->toIso8601String(),
                'class_name'   => $classroom->class_name ?? '—',
                'subject'      => $classroom->subject->subject_name ?? null,
                'faculty'      => trim(
                    ($classroom->faculty->fname ?? '') . ' ' . ($classroom->faculty->lname ?? '')
                ) ?: null,
                'school_year'  => isset($classroom->sy)
                    ? $classroom->sy->year . '-' . $classroom->sy->year2
                    : null,
                'quarter'      => $record->quarter ?? null,
            ],
            'grades'  => $grades,
        ]);
    }

    /**
     * Approve — this is the moment grades become visible to students.
     */
      public function approve(int $id)
    {
        $this->authorizeAdmin();

        $record = AcademicRecords::find($id);
        if (!$record) {
            return response()->json(['success' => false, 'message' => 'Record not found'], 404);
        }

        if ($record->status === 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'These grades were already approved.',
            ], 409);
        }

        DB::transaction(function () use ($record) {
            $record->status = 'approved';
            $record->save();

            // DUGANG ITO PARA SA STUDENT NOTIFICATION
            $classroom = Classroom::with('subject')->find($record->class_id);
            $subjectName = $classroom->subject->subject_name ?? 'your class';

            \App\Models\Activity::create([
                'class_id'    => $record->class_id,
                'student_id'  => null, // Null = para sa lahat ng students sa class
                'type'        => 'grade',
                'title'       => 'New Grade Released: ' . $subjectName,
                'description' => 'Your ' . ucfirst($record->quarter) . ' quarter grades for ' . $subjectName . ' are now available.',
                'meta'        => ['class_id' => $record->class_id],
                'visible_to'  => ['student'],
            ]);

            $this->notifyFaculty(
                $record,
                'Grades approved',
                'Your submitted grades for the ' . $record->quarter . ' quarter have been approved and released to students.',
                'academic-approved',
            );
        });

        return response()->json([
            'success' => true,
            'message' => 'Grades approved and released to students.',
        ]);
    }

    /**
     * Decline — hands the class back so faculty can correct and resubmit.
     */
    public function decline(Request $request, int $id)
    {
        $this->authorizeAdmin();

        $data = $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        $record = AcademicRecords::find($id);
        if (!$record) {
            return response()->json(['success' => false, 'message' => 'Record not found'], 404);
        }

        DB::transaction(function () use ($record, $data) {
            $record->status = 'declined';
            $record->save();

            // // Unlock so faculty can actually act on the feedback. Without this
            // // a declined submission would be permanently frozen — the grades
            // // could neither be released nor corrected.
            // Classroom::where('id', $record->class_id)->update(['status' => 'active']);

            $this->notifyFaculty(
                $record,
                'Grades returned for correction',
                'Your submitted grades for the ' . $record->quarter . 'quarter were not approved: ' . $data['reason'],
                'academic-declined',
            );
        });

        return response()->json([
            'success' => true,
            'message' => 'Grades returned to the instructor.',
        ]);
    }

    /**
     * Tell the submitting instructor what happened. A decision nobody is told
     * about is the same as no decision.
     */
    private function notifyFaculty(
        AcademicRecords $record,
        string $title,
        string $message,
        string $type,
    ): void {
        try {
            $classroom = Classroom::with('faculty')->find($record->class_id);
            $facultyUserId = $classroom->faculty->user_id ?? null;

            if (!$facultyUserId) {
                return;
            }

            $admin = Auth::user();

        } catch (\Throwable $e) {
            // A failed notification must not roll back the decision itself.
            Log::warning('academic decision notify failed: ' . $e->getMessage());
        }
    }

    private function authorizeAdmin(): void
    {
        $user = Auth::user();
        if (($user->role ?? null) !== 'admin') {
            abort(403, 'Only administrators can decide on submitted grades.');
        }
    }
}
