<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\AttendanceExcuse;
use App\Models\Classroom;
use App\Models\Faculties;
use Illuminate\Http\Request;

/**
 * Faculty side of the attendance excuse workflow: list excuses for a class
 * and approve/reject them. Approving upserts an "excused" attendance record
 * for that date so the gradesheet stops counting it as an absence.
 */
class AttendanceExcuseController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * GET /faculties/attendance-excuses/{classSlug}?status=pending
     */
    public function index(Request $request, $classSlug)
    {
        $classId = getClassId($classSlug);

        $query = AttendanceExcuse::with(['student.user:id,name,email,image', 'reviewer:id,name'])
            ->where('class_id', $classId)
            ->orderByRaw("FIELD(status, 'pending') DESC")
            ->orderBy('attendance_date', 'desc');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        return response()->json([
            'success' => true,
            'excuses' => $query->get(),
            'pending_count' => AttendanceExcuse::where('class_id', $classId)
                ->where('status', 'pending')
                ->count(),
        ]);
    }

    /**
     * POST /faculties/attendance-excuses/{id}/review
     * Body: { action: "approve" | "reject", remarks?: string }
     */
    public function review(Request $request, $id)
    {
        $request->validate([
            'action' => 'required|in:approve,reject',
            'remarks' => 'nullable|string|max:500',
        ]);

        $user = auth('api')->user();
        $excuse = AttendanceExcuse::with(['student', 'classroom'])->findOrFail($id);

        // Only the faculty who owns the class (or an admin) may review
        if ($user->role === 'faculty') {
            $faculty = Faculties::where('user_id', $user->id)->first();
            if (!$faculty || (int) $excuse->classroom->faculty_id !== (int) $faculty->id) {
                return response()->json(['success' => false, 'message' => 'Not authorized for this class.'], 403);
            }
        } elseif ($user->role !== 'admin') {
            return response()->json(['success' => false, 'message' => 'Not authorized.'], 403);
        }

        $approved = $request->action === 'approve';

        $excuse->update([
            'status' => $approved ? 'approved' : 'rejected',
            'reviewed_by' => $user->id,
            'reviewed_at' => now(),
            'remarks' => $request->remarks,
        ]);

        if ($approved) {
            $classroom = $excuse->classroom;
            $date = $excuse->attendance_date->format('Y-m-d');

            $attendance = Attendance::where('class_id', $excuse->class_id)
                ->where('student_id', $excuse->student_id)
                ->whereDate('date_time', $date)
                ->first();

            if ($attendance) {
                $attendance->update([
                    'status' => 'excused',
                    'notes' => 'Excused: ' . mb_substr($excuse->reason, 0, 180),
                ]);
            } else {
                Attendance::create([
                    'class_id' => $excuse->class_id,
                    'student_id' => $excuse->student_id,
                    'date_time' => $date . ' 00:00:00',
                    'status' => 'excused',
                    'notes' => 'Excused: ' . mb_substr($excuse->reason, 0, 180),
                    'quarter' => $classroom->quarter,
                ]);
            }
        }

        // Notify the student
        $studentUserId = $excuse->student->user_id ?? null;
        if ($studentUserId) {
            $title = $approved ? 'Excuse Approved' : 'Excuse Rejected';
            $message = 'Your excuse for ' . $excuse->attendance_date->format('M d, Y')
                . ' in ' . ($excuse->classroom->class_name ?? 'class')
                . ' was ' . ($approved ? 'approved' : 'rejected')
                . ($request->remarks ? ': ' . $request->remarks : '.');

        }


        return response()->json(['success' => true, 'excuse' => $excuse->fresh(['student.user', 'reviewer'])]);
    }
}
