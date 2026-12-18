<?php

namespace App\Http\Controllers\API;

use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Dotenv\Validator as DotenvValidator;
use App\Http\Controllers\Controller;
use App\Models\Classroom;
use Illuminate\Http\Request;
use App\Models\Students;
use App\Models\Schoolyear;
use App\Models\Faculties;
use App\Models\Groups;
use App\Models\GroupDetails;
use App\Models\Users;
use App\Models\Skills;
use App\Models\Settings;
use App\Models\Attendance;
use App\Models\Subjects;
use Illuminate\Support\Facades\File;
use App\Models\Classwork;
use App\Helpers\GradeHelper;
use DB;
use URL;
use Illuminate\Support\Str;


class GlobalController extends Controller
{
    public function dashboadData()
    {
        $students = Users::where('role', '=', 'student')->count();
        $faculties = Users::where('role', '=', 'faculty')->count();
        return response()->json(['result' => true, 'students' =>  $students, 'faculties' =>  $faculties], 200);
    }

    /**
     * System-wide analytics for the Admin dashboard.
     * Scoped to the current school year + quarter from Settings.
     * Reuses computeGradesFromClasswork() for pass/fail insights.
     */
    public function adminDashboardOverview()
    {
        $user = auth('api')->user();
        if (!$user || $user->role !== 'admin') {
            return response()->json(['message' => 'Only admins may access this overview.'], 403);
        }

        $settings   = Settings::orderBy('id', 'DESC')->first();
        $currentSy  = $settings?->sy_id;
        $currentQuarter = $settings?->quarter;

        $syRow = $currentSy ? Schoolyear::find($currentSy) : null;
        $syLabel = $syRow ? ($syRow->year . ' - ' . $syRow->year2) : null;
        $QUARTERS = Classwork::QUARTERS;

        // ── Current-quarter classrooms (with the columns computeGrades needs) ────
        $classrooms = DB::table('classroom')
            ->leftJoin('subjects', 'classroom.subject_id', '=', 'subjects.id')
            ->leftJoin('faculty', 'classroom.faculty_id', '=', 'faculty.id')
            ->leftJoin('sections', 'classroom.section_id', '=', 'sections.id')
            ->leftJoin('grade_levels', 'sections.grade_level_id', '=', 'grade_levels.id')
            ->when($currentSy, fn($q) => $q->where('classroom.sy_id', $currentSy))
            ->select(
                'classroom.id',
                'classroom.class_name',
                'sections.name AS section',
                'grade_levels.name AS grade_level',
                'classroom.faculty_id',
                'classroom.subject_id',
                'classroom.subject_id',
                'classroom.ww_weight',
                'classroom.pt_weight',
                'classroom.qa_weight',
                'subjects.subject_name',
                'subjects.subject_code',
                DB::raw("TRIM(CONCAT(faculty.fname,' ',faculty.lname)) AS faculty_name")
            )
            ->get();

        $classIds = $classrooms->pluck('id');

        // ── Totals ────────────────────────────────────────────────────────────
        $totalStudents = DB::table('classroom_students')
            ->whereIn('class_id', $classIds)
            ->distinct('student_id')->count('student_id');
        $totalFaculty = $classrooms->pluck('faculty_id')->filter()->unique()->count();
        $totalClassrooms = $classrooms->count();
        $totalSubjects = $classrooms->pluck('subject_id')->filter()->unique()->count();

        // ── Grades (pass / fail) via shared helper ────────────────────────────
        $computed = $this->computeGradesFromClasswork($classIds, $classrooms);
        $classMeta = $classrooms->keyBy('id');

        $graded = 0; $passed = 0; $failed = 0; $ratingSum = 0.0;
        $failingStudents = [];
        $atRiskClasses = [];
        $facultyAgg = []; // faculty_id => [name, classes, graded, pass]
        // DepEd descriptor bands, ordered best to worst.
        $distBuckets = [
            'Outstanding (90–100)'         => 0,
            'Very Satisfactory (85–89)'    => 0,
            'Satisfactory (80–84)'         => 0,
            'Fairly Satisfactory (75–79)'  => 0,
            'Did Not Meet Expectations'    => 0,
        ];

        // student names for failing list (bulk)
        $studentNameMap = collect();

        foreach ($classIds as $cid) {
            $g = $computed[$cid] ?? [];
            $meta = $classMeta->get($cid);
            $gc = $g['graded_count'] ?? 0;
            $pc = $g['pass_count'] ?? 0;
            $fc = $g['fail_count'] ?? 0;

            $graded += $gc;
            $passed += $pc;
            $failed += $fc;
            if ($gc > 0 && ($g['avg_rating'] ?? null) !== null) {
                $ratingSum += $g['avg_rating'] * $gc;
            }

            // faculty roll-up
            $fid = $meta->faculty_id ?? null;
            if ($fid) {
                if (!isset($facultyAgg[$fid])) {
                    $facultyAgg[$fid] = [
                        'name'    => $meta->faculty_name ?: 'Unknown',
                        'classes' => 0, 'graded' => 0, 'pass' => 0,
                    ];
                }
                $facultyAgg[$fid]['classes']++;
                $facultyAgg[$fid]['graded'] += $gc;
                $facultyAgg[$fid]['pass']   += $pc;
            }

            // at-risk classes (>=1 grade and pass rate < 60%)
            if ($gc > 0) {
                $classPass = round(($pc / $gc) * 100);
                if ($classPass < 60) {
                    $atRiskClasses[] = [
                        'title'     => $meta->class_name ?: 'Untitled',
                        'code'      => $meta->subject_code ?: '',
                        'faculty'   => $meta->faculty_name ?: '—',
                        'pass_rate' => $classPass,
                        'failed'    => $fc,
                    ];
                }
            }

            // rating distribution + failing students
            foreach (($g['student_grades'] ?? []) as $sg) {
                $r = $sg['final_grade'] ?? null;
                if ($r === null) continue;
                if ($r >= 90)      $distBuckets['Outstanding (90–100)']++;
                elseif ($r >= 85)  $distBuckets['Very Satisfactory (85–89)']++;
                elseif ($r >= 80)  $distBuckets['Satisfactory (80–84)']++;
                elseif ($r >= 75)  $distBuckets['Fairly Satisfactory (75–79)']++;
                else               $distBuckets['Did Not Meet Expectations']++;

                if (($sg['remarks'] ?? null) === 'Failed') {
                    $failingStudents[] = [
                        'student_id' => $sg['student_id'],
                        'class_id'   => $cid,
                        'subject'    => $meta->subject_code ?: ($meta->subject_name ?: $meta->class_name),
                        'section'    => $meta->section,
                        'faculty'    => $meta->faculty_name ?: '—',
                        'rating'     => $r,
                    ];
                    $studentNameMap->push($sg['student_id']);
                }
            }
        }

        // resolve failing student names in one query
        if ($studentNameMap->isNotEmpty()) {
            $names = DB::table('students')
                ->whereIn('id', $studentNameMap->unique()->values())
                ->select('id', DB::raw("TRIM(CONCAT(fname,' ',lname)) AS name"), 'lrn AS sid')
                ->get()->keyBy('id');
            $failingStudents = collect($failingStudents)
                ->map(function ($f) use ($names) {
                    $n = $names->get($f['student_id']);
                    $f['name'] = $n->name ?? 'Student #' . $f['student_id'];
                    $f['sid']  = $n->sid ?? null;
                    return $f;
                })
                ->sortByDesc('rating')
                ->take(12)
                ->values()
                ->all();
        }

        $passRate = $graded ? (int) round(($passed / $graded) * 100) : 0;
        $avgRating = $graded ? round($ratingSum / $graded, 2) : null;

        // top faculty by pass rate (needs at least some graded students)
        $topFaculty = collect($facultyAgg)
            ->map(function ($f) {
                $f['pass_rate'] = $f['graded'] ? (int) round(($f['pass'] / $f['graded']) * 100) : 0;
                return $f;
            })
            ->sortByDesc('classes')
            ->take(6)
            ->values()
            ->all();

        usort($atRiskClasses, fn($a, $b) => $a['pass_rate'] <=> $b['pass_rate']);
        $atRiskClasses = array_slice($atRiskClasses, 0, 6);

        // ── Enrollment by grade level ─────────────────────────────────────────
        $enrollmentByGradeLevel = DB::table('classroom_students as cs')
            ->join('students', 'cs.student_id', '=', 'students.id')
            ->leftJoin('grade_levels', 'students.grade_level_id', '=', 'grade_levels.id')
            ->whereIn('cs.class_id', $classIds)
            ->select(
                DB::raw("COALESCE(grade_levels.name, 'Unassigned') AS label"),
                DB::raw('MIN(grade_levels.level_order) AS level_order'),
                DB::raw('COUNT(DISTINCT cs.student_id) AS value')
            )
            ->groupBy('label')
            ->orderBy('level_order')
            ->get()
            ->map(fn($r) => ['label' => $r->label, 'value' => (int) $r->value])
            ->values();

        // ── Attendance: today ─────────────────────────────────────────────────
        $todayRow = DB::table('attendance')
            ->whereIn('class_id', $classIds)
            ->whereDate('date_time', \Carbon\Carbon::today())
            ->selectRaw("
                SUM(status = 'present') as present,
                SUM(status = 'late')    as late,
                SUM(status = 'absent')  as absent,
                COUNT(*)                as total
            ")->first();
        $aPresent = (int) ($todayRow->present ?? 0);
        $aLate    = (int) ($todayRow->late ?? 0);
        $aAbsent  = (int) ($todayRow->absent ?? 0);
        $aTotal   = (int) ($todayRow->total ?? 0);

        // ── Attendance: 14-day trend ──────────────────────────────────────────
        $trendRows = DB::table('attendance')
            ->whereIn('class_id', $classIds)
            ->where('date_time', '>=', \Carbon\Carbon::today()->subDays(13)->startOfDay())
            ->selectRaw("
                DATE(date_time) as d,
                SUM(status = 'present') as present,
                SUM(status = 'late')    as late,
                COUNT(*)                as total
            ")
            ->groupBy('d')->orderBy('d')->get()->keyBy('d');

        $attendanceTrend = collect(range(13, 0))->map(function ($back) use ($trendRows) {
            $day = \Carbon\Carbon::today()->subDays($back);
            $row = $trendRows->get($day->format('Y-m-d'));
            $total = (int) ($row->total ?? 0);
            $att = (int) (($row->present ?? 0) + ($row->late ?? 0));
            return [
                'label' => $day->format('M j'),
                'rate'  => $total > 0 ? round(($att / $total) * 100) : 0,
                'total' => $total,
            ];
        })->values();

        // ── Attendance: whole-period rate + day heatmap (last 12 weeks) ───────
        $curAtt = DB::table('attendance')
            ->whereIn('class_id', $classIds)
            ->selectRaw("SUM(status IN ('present','late')) AS att, COUNT(*) AS total")
            ->first();
        $periodAttendanceRate = ($curAtt->total ?? 0) > 0
            ? (int) round((($curAtt->att ?? 0) / $curAtt->total) * 100)
            : null;

        $heatmap = DB::table('attendance')
            ->whereIn('class_id', $classIds)
            ->where('date_time', '>=', \Carbon\Carbon::today()->subDays(83)->startOfDay())
            ->selectRaw("DATE(date_time) AS d, SUM(status IN ('present','late')) AS att, COUNT(*) AS total")
            ->groupBy('d')->orderBy('d')->get()
            ->map(fn($r) => [
                'date'  => $r->d,
                'rate'  => $r->total ? (int) round(($r->att / $r->total) * 100) : null,
                'total' => (int) $r->total,
            ])->values();

        // ── Previous-period comparison (for KPI trend pills) ──────────────────
        // A class runs the whole school year, so the comparable prior period is
        // the previous school year — not the previous quarter. The current-period
        // figures above already span all three quarters of the active year.
        $previous = null;
        if ($currentSy) {
            $prevSyRow = Schoolyear::where('year', '<', $syRow?->year ?? 0)
                ->orderBy('year', 'DESC')
                ->first();

            if ($prevSyRow) {
                $previous = Cache::remember("adm_prev_sy_{$prevSyRow->id}", 1800, function () use ($prevSyRow) {
                    $prevClasses = DB::table('classroom')
                        ->where('sy_id', $prevSyRow->id)
                        ->select('id', 'faculty_id', 'subject_id', 'ww_weight', 'pt_weight', 'qa_weight')
                        ->get();
                    $ids = $prevClasses->pluck('id');
                    if ($ids->isEmpty()) return null;

                    $students = DB::table('classroom_students')
                        ->whereIn('class_id', $ids)->distinct('student_id')->count('student_id');
                    $att = DB::table('attendance')->whereIn('class_id', $ids)
                        ->selectRaw("SUM(status IN ('present','late')) AS att, COUNT(*) AS total")->first();

                    $g = $this->computeGradesFromClasswork($ids, $prevClasses);
                    $graded = 0; $passed = 0; $sum = 0.0;
                    foreach ($g as $cg) {
                        $graded += $cg['graded_count'];
                        $passed += $cg['pass_count'];
                        if (($cg['avg_rating'] ?? null) !== null) $sum += $cg['avg_rating'] * $cg['graded_count'];
                    }

                    return [
                        'label'           => $prevSyRow->year . ' - ' . $prevSyRow->year2,
                        'students'        => (int) $students,
                        'faculty'         => $prevClasses->pluck('faculty_id')->filter()->unique()->count(),
                        'classrooms'      => $ids->count(),
                        'graded'          => $graded,
                        'pass_rate'       => $graded ? (int) round(($passed / $graded) * 100) : null,
                        'avg_rating'      => $graded ? round($sum / $graded, 2) : null,
                        'attendance_rate' => ($att->total ?? 0) > 0 ? (int) round(($att->att / $att->total) * 100) : null,
                    ];
                });
            }
        }

        // ── Classwork totals ──────────────────────────────────────────────────
        $cwRow = DB::table('classwork')
            ->whereIn('class_id', $classIds)
            ->selectRaw("COUNT(*) as total, SUM(published = 1) as published, SUM(published = 0) as draft")
            ->first();

        return response()->json([
            'period' => [
                'sy'       => $syLabel,
                'quarter' => $QUARTERS[$currentQuarter] ?? $currentQuarter,
            ],
            'totals' => [
                'students'   => (int) $totalStudents,
                'faculty'    => (int) $totalFaculty,
                'classrooms' => (int) $totalClassrooms,
                'subjects'   => (int) $totalSubjects,
            ],
            'grades' => [
                'graded'     => $graded,
                'passed'     => $passed,
                'failed'     => $failed,
                'pass_rate'  => $passRate,
                'avg_rating' => $avgRating,
            ],
            'grade_distribution'   => collect($distBuckets)
                ->map(fn($v, $k) => ['label' => $k, 'value' => (int) $v])->values(),
            'failing_students'     => $failingStudents,
            'at_risk_classes'      => $atRiskClasses,
            'top_faculty'          => $topFaculty,
            'enrollment_by_grade_level' => $enrollmentByGradeLevel,
            'attendance' => [
                'today' => [
                    'present' => $aPresent,
                    'late'    => $aLate,
                    'absent'  => $aAbsent,
                    'total'   => $aTotal,
                    'rate'    => $aTotal > 0 ? round((($aPresent + $aLate) / $aTotal) * 100) : 0,
                ],
                'trend'       => $attendanceTrend,
                'period_rate' => $periodAttendanceRate,
                'heatmap'     => $heatmap,
            ],
            'previous' => $previous,
            'classwork' => [
                'total'     => (int) ($cwRow->total ?? 0),
                'published' => (int) ($cwRow->published ?? 0),
                'draft'     => (int) ($cwRow->draft ?? 0),
            ],
        ], 200);
    }

    /**
     * Auto-generated early-warning alerts for admins, computed from the
     * current period: low attendance, faculty behind on grading, and
     * failing classes. Ack state is per-admin in admin_alert_acks.
     */
    public function adminAlerts()
    {
        $user = auth('api')->user();
        if (!$user || $user->role !== 'admin') {
            return response()->json(['message' => 'Only admins may access alerts.'], 403);
        }

        $settings   = Settings::orderBy('id', 'DESC')->first();
        $currentSy  = $settings?->sy_id;
        $currentQuarter = $settings?->quarter;
        $periodKey  = "{$currentSy}-{$currentQuarter}";

        $classrooms = DB::table('classroom')
            ->leftJoin('subjects', 'classroom.subject_id', '=', 'subjects.id')
            ->leftJoin('faculty', 'classroom.faculty_id', '=', 'faculty.id')
            ->leftJoin('sections', 'classroom.section_id', '=', 'sections.id')
            ->leftJoin('grade_levels', 'sections.grade_level_id', '=', 'grade_levels.id')
            ->when($currentSy, fn($q) => $q->where('classroom.sy_id', $currentSy))
            ->select(
                'classroom.id',
                'classroom.class_name',
                'sections.name AS section',
                'grade_levels.name AS grade_level',
                'classroom.faculty_id',
                'classroom.subject_id',
                'classroom.ww_weight',
                'classroom.pt_weight',
                'classroom.qa_weight',
                'subjects.subject_code',
                DB::raw("TRIM(CONCAT(faculty.fname,' ',faculty.lname)) AS faculty_name")
            )
            ->get();
        $classIds  = $classrooms->pluck('id');
        $classMeta = $classrooms->keyBy('id');

        $alerts = [];
        $push = function ($type, $ref, $severity, $title, $detail, $value = null) use (&$alerts, $periodKey) {
            $alerts[] = [
                'key'      => md5("{$type}|{$ref}|{$periodKey}"),
                'type'     => $type,
                'severity' => $severity, // critical | warning
                'title'    => $title,
                'detail'   => $detail,
                'value'    => $value,
            ];
        };

        // 1) Classrooms with low attendance (< 75%)
        $attRows = DB::table('attendance')
            ->whereIn('class_id', $classIds)
            ->selectRaw("class_id,
                COUNT(DISTINCT DATE(date_time)) AS sessions,
                SUM(status IN ('present','late')) AS att,
                COUNT(*) AS total")
            ->groupBy('class_id')->get();
        foreach ($attRows as $r) {
            if (($r->total ?? 0) < 1 || ($r->sessions ?? 0) < 2) continue; // ignore 1-session noise
            $rate = (int) round(($r->att / $r->total) * 100);
            if ($rate >= 75) continue;
            $meta = $classMeta->get($r->class_id);
            if (!$meta) continue;
            $push(
                'attendance', $r->class_id,
                $rate < 60 ? 'critical' : 'warning',
                "Low attendance — {$meta->class_name}" . ($meta->section ? " · {$meta->section}" : ''),
                "{$rate}% attendance across {$r->sessions} sessions" . ($meta->faculty_name ? " · {$meta->faculty_name}" : ''),
                $rate
            );
        }

        // 2) Failing classes + 3) faculty behind on grading (shared computation)
        $computed = $this->computeGradesFromClasswork($classIds, $classrooms);
        $enrolled = DB::table('classroom_students')
            ->whereIn('class_id', $classIds)
            ->selectRaw('class_id, COUNT(*) AS c')
            ->groupBy('class_id')->get()->keyBy('class_id');

        $facPending = []; // faculty_id => [name, pending, classes]
        foreach ($classIds as $cid) {
            $g    = $computed[$cid] ?? [];
            $meta = $classMeta->get($cid);
            $gc   = $g['graded_count'] ?? 0;
            $pc   = $g['pass_count'] ?? 0;

            if ($gc > 0) {
                $passRate = (int) round(($pc / $gc) * 100);
                if ($passRate < 60) {
                    $push(
                        'failing_class', $cid,
                        $passRate < 40 ? 'critical' : 'warning',
                        "Failing class — {$meta->class_name}" . ($meta->subject_code ? " ({$meta->subject_code})" : ''),
                        "{$passRate}% pass rate · " . (($g['fail_count'] ?? 0)) . " failing" . ($meta->faculty_name ? " · {$meta->faculty_name}" : ''),
                        $passRate
                    );
                }
            }

            $pending = max(0, (int) ($enrolled[$cid]->c ?? 0) - $gc);
            if ($pending > 0 && $meta?->faculty_id) {
                $f = $facPending[$meta->faculty_id] ?? ['name' => $meta->faculty_name ?: 'Unknown', 'pending' => 0, 'classes' => 0];
                $f['pending'] += $pending;
                $f['classes'] += 1;
                $facPending[$meta->faculty_id] = $f;
            }
        }

        foreach ($facPending as $fid => $f) {
            if ($f['pending'] < 5) continue; // small backlogs aren't alert-worthy
            $push(
                'grading', $fid,
                $f['pending'] >= 20 ? 'critical' : 'warning',
                "Grades pending — {$f['name']}",
                "{$f['pending']} ungraded enrollments across {$f['classes']} class" . ($f['classes'] > 1 ? 'es' : ''),
                $f['pending']
            );
        }

        // Ack state for this admin
        $acked = DB::table('admin_alert_acks')
            ->where('user_id', $user->id)
            ->whereIn('alert_key', collect($alerts)->pluck('key'))
            ->pluck('alert_key')->all();
        $alerts = collect($alerts)->map(function ($a) use ($acked) {
            $a['acked'] = in_array($a['key'], $acked, true);
            return $a;
        });

        $rank = ['critical' => 0, 'warning' => 1];
        $alerts = $alerts
            ->sortBy(fn($a) => [$a['acked'] ? 1 : 0, $rank[$a['severity']] ?? 2, -($a['value'] ?? 0)])
            ->values();

        return response()->json([
            'alerts' => $alerts,
            'totals' => [
                'critical' => $alerts->where('severity', 'critical')->count(),
                'warning'  => $alerts->where('severity', 'warning')->count(),
                'unacked'  => $alerts->where('acked', false)->count(),
            ],
        ], 200);
    }

    /** Acknowledge (or un-acknowledge) admin alerts for the signed-in admin. */
    public function ackAdminAlert(Request $request)
    {
        $user = auth('api')->user();
        if (!$user || $user->role !== 'admin') {
            return response()->json(['message' => 'Only admins may update alerts.'], 403);
        }

        $keys = array_filter(array_map('strval', (array) ($request->input('keys') ?? [$request->input('key')])));
        if (!$keys) return response()->json(['result' => false, 'message' => 'No alert keys given.'], 422);

        if ($request->boolean('unack')) {
            DB::table('admin_alert_acks')->where('user_id', $user->id)->whereIn('alert_key', $keys)->delete();
        } else {
            DB::table('admin_alert_acks')->insertOrIgnore(array_map(fn($k) => [
                'alert_key'  => $k,
                'user_id'    => $user->id,
                'created_at' => now(),
                'updated_at' => now(),
            ], $keys));
        }

        return response()->json(['result' => true], 200);
    }

    /**
     * Current-period academic summary for one student (admin drill-down
     * from dashboard lists). Mirrors the enrollment shape of getSYDetails.
     */
    public function adminStudentSummary($id)
    {
        $user = auth('api')->user();
        if (!$user || $user->role !== 'admin') {
            return response()->json(['message' => 'Only admins may access this summary.'], 403);
        }

        $settings   = Settings::orderBy('id', 'DESC')->first();
        $currentSy  = $settings?->sy_id;
        $currentQuarter = $settings?->quarter;

        $student = DB::table('students')
            ->join('users', 'students.user_id', '=', 'users.id')
            ->leftJoin('grade_levels', 'students.grade_level_id', '=', 'grade_levels.id')
            ->leftJoin('sections', 'students.section_id', '=', 'sections.id')
            ->where('students.id', $id)
            ->select(
                'students.id',
                'students.lrn',
                DB::raw("TRIM(CONCAT(students.fname,' ',
                    COALESCE(CONCAT(LEFT(students.mname,1),'. '),''),
                    students.lname)) AS name"),
                'users.email',
                'users.image',
                'grade_levels.name AS grade_level',
                'sections.name AS section'
            )
            ->first();
        if (!$student) return response()->json(['message' => 'Student not found.'], 404);

        $classrooms = DB::table('classroom')
            ->join('classroom_students as cs', 'classroom.id', '=', 'cs.class_id')
            ->leftJoin('subjects', 'classroom.subject_id', '=', 'subjects.id')
            ->leftJoin('faculty', 'classroom.faculty_id', '=', 'faculty.id')
            ->leftJoin('sections', 'classroom.section_id', '=', 'sections.id')
            ->leftJoin('grade_levels', 'sections.grade_level_id', '=', 'grade_levels.id')
            ->where('cs.student_id', $id)
            ->when($currentSy, fn($q) => $q->where('classroom.sy_id', $currentSy))
            ->select(
                'classroom.id',
                'classroom.class_name',
                'sections.name AS section',
                'grade_levels.name AS grade_level',
                'classroom.subject_id',
                'classroom.ww_weight',
                'classroom.pt_weight',
                'classroom.qa_weight',
                'subjects.subject_name',
                'subjects.subject_code',
                DB::raw("TRIM(CONCAT(faculty.fname,' ',faculty.lname)) AS faculty_name")
            )
            ->get();

        $computed = $this->computeGradesFromClasswork($classrooms->pluck('id'), $classrooms);

        $rows = $classrooms->map(function ($c) use ($computed, $id) {
            $sg = collect($computed[$c->id]['student_grades'] ?? [])->firstWhere('student_id', (int) $id);
            return [
                'class_id'     => $c->id,
                'class_name'   => $c->class_name,
                'section'      => $c->section,
                'subject_name' => $c->subject_name,
                'subject_code' => $c->subject_code,
                'faculty_name' => $c->faculty_name,
                'q1_grade'     => $sg['q1_grade'] ?? null,
                'q2_grade'     => $sg['q2_grade'] ?? null,
                'q3_grade'     => $sg['q3_grade'] ?? null,
                'final_grade'  => $sg['final_grade'] ?? null,
                'remarks'      => $sg['remarks'] ?? null,
            ];
        })->values();

        return response()->json(['result' => true, 'student' => $student, 'rows' => $rows], 200);
    }

    public function getSchoolyears()
    {
        $schoolyear = Schoolyear::orderBy('id', 'DESC')->get();

        // ── Current period comes from Settings (set on the Settings page) ─────
        $settings    = Settings::orderBy('id', 'DESC')->first();
        $currentSyId = $settings?->sy_id;
        $currentQuarter  = $settings?->quarter;

        // ── Per-year totals (distinct, not summed across quarters) ────────────
        $syClass = DB::table('classroom')
            ->select('sy_id',
                DB::raw('COUNT(DISTINCT id) AS class_count'),
                DB::raw('COUNT(DISTINCT faculty_id) AS faculty_count'))
            ->groupBy('sy_id')->get()->keyBy('sy_id');

        $syStudent = DB::table('classroom_students as cs')
            ->join('classroom', 'cs.class_id', '=', 'classroom.id')
            ->select('classroom.sy_id', DB::raw('COUNT(DISTINCT cs.student_id) AS student_count'))
            ->groupBy('classroom.sy_id')->get()->keyBy('sy_id');

        // ── Per-year + per-quarter breakdown ──────────────────────────────────
        // Every class runs all three quarters, so a quarter's class / faculty /
        // student headcount is the year's headcount. Only the grade figures below
        // actually differ per quarter, and those come from the classwork rows.
        $quarterClass = collect();
        $quarterStudent = collect();
        foreach (Classwork::getQuarters() as $qKey) {
            foreach ($syClass as $syId => $row) {
                $quarterClass->put($syId . '-' . $qKey, $row);
            }
            foreach ($syStudent as $syId => $row) {
                $quarterStudent->put($syId . '-' . $qKey, $row);
            }
        }

        // ── Academic insights (pass rate / avg grade) per year + quarter ──────
        $allClassrooms = DB::table('classroom')
            ->select('id', 'sy_id', 'quarter', 'subject_id', 'ww_weight', 'pt_weight', 'qa_weight')
            ->get();

        // Cache the heavy grade computation; bust it whenever any grade-affecting
        // table changes (count + latest updated_at form the cache signature).
        $fp = fn($t) => DB::table($t)->selectRaw('COUNT(*) c, COALESCE(MAX(updated_at), 0) m')->first();
        $sig = md5(json_encode([
            $fp('classwork_scores'), $fp('classwork'), $fp('attendance'),
            $fp('classroom'), $fp('classroom_students'),
        ]));
        $computed = Cache::remember("sy_grades_{$sig}", 3600, function () use ($allClassrooms) {
            $full = $this->computeGradesFromClasswork($allClassrooms->pluck('id'), $allClassrooms);
            $slim = [];
            foreach ($full as $cid => $g) {
                $slim[$cid] = [
                    'graded_count' => $g['graded_count'],
                    'pass_count'   => $g['pass_count'],
                    'fail_count'   => $g['fail_count'],
                    'avg_rating'   => $g['avg_rating'],
                    'by_quarter'   => $g['by_quarter'],
                ];
            }
            return $slim;
        });
        $clsMeta  = $allClassrooms->keyBy('id');

        $syGrade      = [];
        $quarterGrade = [];
        $acc = function (&$bucket, $key, $g) {
            if (!isset($bucket[$key])) $bucket[$key] = ['graded' => 0, 'pass' => 0, 'fail' => 0, 'sum' => 0.0];
            $bucket[$key]['graded'] += $g['graded_count'];
            $bucket[$key]['pass']   += $g['pass_count'];
            $bucket[$key]['fail']   += $g['fail_count'];
            $bucket[$key]['sum']    += ($g['avg_rating'] !== null ? $g['avg_rating'] * $g['graded_count'] : 0);
        };
        foreach ($computed as $classId => $g) {
            $meta = $clsMeta->get($classId);
            if (!$meta) continue;
            $acc($syGrade, $meta->sy_id, $g);
            // Each class contributes to every quarter it has graded work in —
            // not to the single quarter its `quarter` pointer happens to name.
            foreach (($g['by_quarter'] ?? []) as $quarter => $qg) {
                $acc($quarterGrade, $meta->sy_id . '-' . $quarter, $qg);
            }
        }
        $insight = function ($b) {
            $graded = $b['graded'] ?? 0;
            return [
                'graded'     => $graded,
                'passed'     => $b['pass'] ?? 0,
                'failed'     => $b['fail'] ?? 0,
                'pass_rate'  => $graded ? (int) round(($b['pass'] / $graded) * 100) : null,
                'avg_rating' => $graded ? round($b['sum'] / $graded, 2) : null,
            ];
        };

        $QUARTERS = Classwork::QUARTERS;

        $schoolyear = $schoolyear->map(function ($sy) use ($syClass, $syStudent, $quarterClass, $quarterStudent, $syGrade, $quarterGrade, $insight, $QUARTERS, $currentSyId, $currentQuarter) {
            $quarters = [];
            foreach ($QUARTERS as $key => $label) {
                $k  = $sy->id . '-' . $key;
                $gi = $insight($quarterGrade[$k] ?? []);
                $quarters[] = array_merge([
                    'key'        => $key,
                    'label'      => $label,
                    'classes'    => (int) ($quarterClass[$k]->class_count   ?? 0),
                    'faculty'    => (int) ($quarterClass[$k]->faculty_count ?? 0),
                    'students'   => (int) ($quarterStudent[$k]->student_count ?? 0),
                    'is_current' => ($sy->id == $currentSyId && $currentQuarter === $key),
                ], $gi);
            }

            $syi = $insight($syGrade[$sy->id] ?? []);
            $sy->quarters        = $quarters;
            $sy->is_current      = ($sy->id == $currentSyId);
            $sy->current_quarter = ($sy->id == $currentSyId) ? $currentQuarter : null;
            $sy->class_count      = (int) ($syClass[$sy->id]->class_count   ?? 0);
            $sy->faculty_count    = (int) ($syClass[$sy->id]->faculty_count ?? 0);
            $sy->student_count    = (int) ($syStudent[$sy->id]->student_count ?? 0);
            $sy->graded           = $syi['graded'];
            $sy->passed           = $syi['passed'];
            $sy->failed           = $syi['failed'];
            $sy->pass_rate        = $syi['pass_rate'];
            $sy->avg_rating       = $syi['avg_rating'];
            return $sy;
        });

        return response()->json([
            'result'     => true,
            'schoolyear' => $schoolyear,
            'current'    => ['sy_id' => $currentSyId, 'quarter' => $currentQuarter],
        ], 200);
    }

    public function getSYDetails(Request $request, $id)
    {
        $sy       = Schoolyear::findOrFail($id);
        $settings = Settings::orderBy('id', 'DESC')->first();
        $quarter = $request->input('quarter', $settings?->quarter);

        // ── Classrooms (metadata only, no grade JOIN) ────────────────────────
        $classrooms = DB::table('classroom')
            ->leftJoin('faculty',  'classroom.faculty_id',  '=', 'faculty.id')
            ->leftJoin('users as fu', 'faculty.user_id',    '=', 'fu.id')
            ->leftJoin('subjects', 'classroom.subject_id',  '=', 'subjects.id')
            ->leftJoin(
                DB::raw('(SELECT class_id, COUNT(*) AS enrolled FROM classroom_students GROUP BY class_id) enr'),
                'classroom.id', '=', 'enr.class_id'
            )
            ->where('classroom.sy_id', $id)
            ->select(
                'classroom.id',
                'classroom.class_name',
                'classroom.section_id',
                'classroom.quarter',
                'classroom.status',
                'classroom.faculty_id',
                'classroom.subject_id',
                'classroom.subject_id',
                'classroom.ww_weight',
                'classroom.pt_weight',
                'classroom.qa_weight',
                'subjects.subject_name',
                'subjects.subject_code',
                DB::raw("CONCAT(faculty.fname, ' ', faculty.lname) AS faculty_name"),
                'fu.image AS faculty_image',
                DB::raw('COALESCE(enr.enrolled, 0) AS student_count')
            )
            ->orderBy('classroom.class_name')
            ->get();

        $classroomIds = $classrooms->pluck('id');

        // ── Enrollments (no grade JOIN) ──────────────────────────────────────
        $enrollments = DB::table('classroom_students as cs')
            ->join('classroom',  'cs.class_id',       '=', 'classroom.id')
            ->join('students',   'cs.student_id',     '=', 'students.id')
            ->join('users',      'students.user_id',  '=', 'users.id')
            ->leftJoin('grade_levels', 'students.grade_level_id', '=', 'grade_levels.id')
            ->leftJoin('sections',     'students.section_id',     '=', 'sections.id')
            ->leftJoin('subjects',     'classroom.subject_id',    '=', 'subjects.id')
            ->leftJoin('faculty',    'classroom.faculty_id',   '=', 'faculty.id')
            ->whereIn('cs.class_id', $classroomIds)
            ->select(
                'cs.id AS enrollment_id',
                'students.id AS student_db_id',
                'students.lrn',
                DB::raw("TRIM(CONCAT(students.fname,' ',
                    COALESCE(CONCAT(LEFT(students.mname,1),'. '),''),
                    students.lname)) AS student_name"),
                'users.email AS student_email',
                'users.image AS student_image',
                'students.grade_level_id',
                'grade_levels.name AS grade_level',
                'students.section_id',
                'sections.name AS section',
                'classroom.id AS class_id',
                'classroom.class_name',
                'classroom.section_id',
                'classroom.quarter',
                'classroom.status',
                'classroom.subject_id',
                'subjects.subject_name',
                'subjects.subject_code',
                'classroom.faculty_id',
                DB::raw("CONCAT(faculty.fname,' ',faculty.lname) AS faculty_name"),
                'cs.student_id AS cs_student_id'
            )
            ->orderBy('students.lname')
            ->get();

        // ── Compute grades from classwork (same logic as GradeSheetTab) ──────
        $computedGrades = $this->computeGradesFromClasswork($classroomIds, $classrooms);

        // ── Merge computed grades into classrooms ────────────────────────────
        $classrooms = $classrooms->map(function ($cls) use ($computedGrades) {
            $g = $computedGrades[$cls->id] ?? [];
            $cls->graded_count = $g['graded_count'] ?? 0;
            $cls->pass_count   = $g['pass_count']   ?? 0;
            $cls->fail_count   = $g['fail_count']   ?? 0;
            $cls->avg_rating   = $g['avg_rating']   ?? null;
            return $cls;
        });

        // ── Merge computed grades into enrollments ───────────────────────────
        $enrollments = $enrollments->map(function ($enr) use ($computedGrades) {
            $g = $computedGrades[$enr->class_id] ?? [];
            $sg = collect($g['student_grades'] ?? [])
                ->firstWhere('student_id', $enr->cs_student_id);
            $enr->q1_grade    = $sg['q1_grade']    ?? null;
            $enr->q2_grade    = $sg['q2_grade']    ?? null;
            $enr->q3_grade    = $sg['q3_grade']    ?? null;
            $enr->final_grade = $sg['final_grade'] ?? null;
            $enr->remarks     = $sg['remarks']     ?? null;
            unset($enr->cs_student_id);
            return $enr;
        });

        // ── Faculty ─────────────────────────────────────────────────────────
        $faculties = DB::table('faculty')
            ->join('users', 'faculty.user_id', '=', 'users.id')
            ->whereIn('faculty.id', $classrooms->pluck('faculty_id')->unique()->filter())
            ->select(
                'faculty.id',
                DB::raw("CONCAT(faculty.fname, ' ', faculty.lname) AS name"),
                'users.email', 'users.image', 'faculty.phone'
            )
            ->orderBy('faculty.lname')
            ->get();

        // ── Filter option lists ──────────────────────────────────────────────
        $filters = [
            'grade_levels' => DB::table('grade_levels')
                ->whereIn('id', $enrollments->pluck('grade_level_id')->unique()->filter())
                ->select('id', 'name')->orderBy('level_order')->get(),
            'sections'     => DB::table('sections')
                ->whereIn('id', $enrollments->pluck('section_id')->unique()->filter())
                ->select('id', 'name')->orderBy('name')->get(),
            'faculties'   => $faculties->map(fn($f) => ['id' => $f->id, 'name' => $f->name])->values(),
            'subjects'    => DB::table('subjects')
                ->whereIn('id', $classrooms->pluck('subject_id')->unique()->filter())
                ->select('id', 'subject_name AS name', 'subject_code AS code')
                ->orderBy('subject_name')->get(),
        ];

        // ── Stats ────────────────────────────────────────────────────────────
        $graded     = $enrollments->whereNotNull('final_grade');
        $passedRows = $graded->where('remarks', 'Passed');
        $failedRows = $graded->where('remarks', 'Failed');

        $stats = [
            'classrooms'  => $classrooms->count(),
            'faculties'   => $faculties->count(),
            'students'    => $enrollments->pluck('student_db_id')->unique()->count(),
            'enrollments' => $enrollments->count(),
            'passed'      => $passedRows->pluck('student_db_id')->unique()->count(),
            'failed'      => $failedRows->pluck('student_db_id')->unique()->count(),
            'not_graded'  => $enrollments->whereNull('final_grade')->pluck('student_db_id')->unique()->count(),
            'avg_rating'  => $graded->count() ? round($graded->avg('final_grade'), 2) : null,
            'pass_rate'   => $graded->count() ? round(($passedRows->count() / $graded->count()) * 100, 1) : 0,
        ];

        return response()->json([
            'result'      => true,
            'schoolyear'  => $sy,
            'quarter'     => $quarter,
            'classrooms'  => $classrooms,
            'enrollments' => $enrollments,
            'faculties'   => $faculties,
            'filters'     => $filters,
            'stats'       => $stats,
        ]);
    }


   /**
 * Create or update a classroom from the admin School Year details page.
 * Admin assigns the instructor (faculty_id) and the class is scoped to the
 * viewed school year ($id) and its quarter.
 */
public function storeSYClassroom(Request $request, $id)
{
    $sy = Schoolyear::findOrFail($id);
    $settings = Settings::orderBy('id', 'DESC')->first();
    $quarter = $request->input('quarter') ?: ($settings?->quarter ?: 'first');

    $request->validate([
        'faculty_id' => 'required|integer|exists:faculty,id',
        'subject_id' => 'required|integer|exists:subjects,id',
        'section_id' => 'required|integer|exists:sections,id',
        'class_name' => 'required|string',
    ]);

    // Read the payload id explicitly: `$request->id` would fall back to the
    // route's own `{id}` (the school year) whenever the body omits it, so a
    // create would be mistaken for an edit.
    $classroomId = $request->input('id');

    // Unique slug within the school year (skip the current row on edit).
    $baseSlug = Str::slug($sy->year . '-' . $sy->year2 . '-' . $request->class_name);
    $slug = $baseSlug;
    $counter = 1;
    while (
        Classroom::where('slug', $slug)
            ->when($classroomId, fn($q) => $q->where('id', '!=', $classroomId))
            ->exists()
    ) {
        $slug = $baseSlug . '_v' . $counter;
        $counter++;
    }

    $payload = [
        'sy_id'      => $id,
        'faculty_id' => $request->faculty_id,
        'subject_id' => $request->subject_id,
        'section_id' => $request->section_id,
        'class_name' => $request->class_name,
        'quarter'    => $quarter,
        'slug'       => $slug,
    ];

    // ── UPDATE ──
    if ($classroomId) {
        Classroom::findOrFail($classroomId)->update($payload);
        return response()->json(['result' => true, 'success' => true, 'message' => 'Classroom updated'], 200);
    }

    // ── DUPLICATE CHECK (bago mag-create) ──
    $duplicate = Classroom::where('sy_id', $id)
        ->where('faculty_id', $request->faculty_id)
        ->where('subject_id', $request->subject_id)
        ->where('section_id', $request->section_id)
        ->where('quarter', $quarter)
        ->first();

    if ($duplicate) {
        return response()->json([
            'result'  => false,
            'success' => false,
            'message' => 'This classroom already exists for this school year and quarter.',
            'existing_id'   => $duplicate->id,
            'existing_slug' => $duplicate->slug,
        ], 422);
    }

    // ── CREATE (with try-catch para sa race condition) ──
    try {
        $classroom = Classroom::create($payload);
    } catch (\Illuminate\Database\QueryException $e) {
        // MySQL duplicate entry error code = 1062
        if (($e->errorInfo[1] ?? null) === 1062) {
            return response()->json([
                'result'  => false,
                'success' => false,
                'message' => 'This classroom already exists for this school year and quarter.',
            ], 422);
        }
        throw $e;
    }

    return response()->json([
        'result' => true, 'success' => true, 'message' => 'Classroom created',
        'classroom' => ['id' => $classroom->id, 'slug' => $classroom->slug, 'class_name' => $classroom->class_name],
    ], 200);
}

    /**
     * Bulk DepEd class-record grades for a set of classrooms.
     *
     * Loads every enrolment, classwork item and score in a handful of queries,
     * then computes each learner's three quarterly grades and their final
     * grade. Attendance is not a component — DepEd keeps it out of the grade.
     *
     * @return array<int, array{graded_count:int, pass_count:int, fail_count:int, avg_rating:?float, student_grades:array}>
     */
    private function computeGradesFromClasswork($classroomIds, $classrooms)
    {
        if ($classroomIds->isEmpty()) return [];

        $classroomMap = $classrooms->keyBy('id');

        // Subject-level weights, so a classroom with no override still grades
        // against its learning area's split.
        $subjectWeights = DB::table('subjects')
            ->whereIn('id', $classrooms->pluck('subject_id')->filter()->unique())
            ->get(['id', 'ww_weight', 'pt_weight', 'qa_weight'])
            ->keyBy('id');

        $allEnrollments = DB::table('classroom_students')
            ->whereIn('class_id', $classroomIds)
            ->select('class_id', 'student_id')
            ->get()
            ->groupBy('class_id');

        $allClasswork = DB::table('classwork')
            ->whereIn('class_id', $classroomIds)
            ->where('published', 1)
            ->select('id', 'class_id', 'type', 'quarter', 'points_possible')
            ->get();

        $cwIds = $allClasswork->pluck('id');
        $allScores = $cwIds->isEmpty() ? collect() :
            DB::table('classwork_scores')
                ->whereIn('classwork_id', $cwIds)
                ->select('classwork_id', 'student_id', 'score')
                ->get()
                ->groupBy('classwork_id');

        $results = [];

        foreach ($classroomIds as $classId) {
            $cls       = $classroomMap->get($classId);
            $students  = $allEnrollments->get($classId, collect());
            $classwork = $allClasswork->where('class_id', $classId);

            $subject = $cls?->subject_id ? $subjectWeights->get($cls->subject_id) : null;
            $weights = [
                'ww' => (int) ($cls->ww_weight ?? $subject->ww_weight ?? 40),
                'pt' => (int) ($cls->pt_weight ?? $subject->pt_weight ?? 40),
                'qa' => (int) ($cls->qa_weight ?? $subject->qa_weight ?? 20),
            ];

            $studentGrades = [];

            foreach ($students as $enr) {
                $sid = $enr->student_id;
                $quarterly = [];

                foreach (Classwork::getQuarters() as $quarter) {
                    $components = [];

                    foreach (Classwork::TYPE_WEIGHT_KEY as $type => $weightKey) {
                        $items = $classwork->where('type', $type)->where('quarter', $quarter);

                        $earned   = 0.0;
                        $recorded = 0;
                        foreach ($items as $cw) {
                            $score = $allScores->get($cw->id, collect())->firstWhere('student_id', $sid);
                            if ($score && $score->score !== null) {
                                $recorded++;
                                $earned += (float) $score->score;
                            }
                        }

                        $components[$weightKey] = [
                            'total'    => (float) $items->sum('points_possible'),
                            'earned'   => $earned,
                            'recorded' => $recorded,
                        ];
                    }

                    $quarterly[$quarter] = GradeHelper::quarterlyGrade($components, $weights)['quarterlyGrade'];
                }

                $finalGrade = GradeHelper::finalGrade(array_values($quarterly));

                $studentGrades[] = [
                    'student_id'  => $sid,
                    'q1_grade'    => $quarterly['first'],
                    'q2_grade'    => $quarterly['second'],
                    'q3_grade'    => $quarterly['third'],
                    'final_grade' => $finalGrade,
                    'remarks'     => GradeHelper::remarks($finalGrade) ?: null,
                ];
            }

            $graded = collect($studentGrades)->whereNotNull('final_grade');

            // Per-quarter aggregates. A class runs the whole year, so it appears
            // in all three quarters; what varies is how much of its classwork has
            // been graded in each one.
            $qKey = ['first' => 'q1_grade', 'second' => 'q2_grade', 'third' => 'q3_grade'];
            $byQuarter = [];
            foreach ($qKey as $quarter => $field) {
                $qGrades = collect($studentGrades)->pluck($field)->filter(fn($g) => $g !== null);
                $byQuarter[$quarter] = [
                    'graded_count' => $qGrades->count(),
                    'pass_count'   => $qGrades->filter(fn($g) => $g >= GradeHelper::PASSING_GRADE)->count(),
                    'fail_count'   => $qGrades->filter(fn($g) => $g < GradeHelper::PASSING_GRADE)->count(),
                    'avg_rating'   => $qGrades->count() ? round($qGrades->avg(), 2) : null,
                ];
            }

            $results[$classId] = [
                'graded_count'   => $graded->count(),
                'pass_count'     => $graded->where('remarks', 'Passed')->count(),
                'fail_count'     => $graded->where('remarks', 'Failed')->count(),
                'avg_rating'     => $graded->count() ? round($graded->avg('final_grade'), 2) : null,
                'by_quarter'     => $byQuarter,
                'student_grades' => $studentGrades,
            ];
        }

        return $results;
    }

    public function settings()
    {
        $settings = Settings::orderBy('id', 'DESC')->first();
        return response()->json(['result' => true, 'settings' =>  $settings], 200);
    }


    /**
     * The three DepEd grading periods, as { key, name } pairs for pickers.
     */
    public function getQuarters()
    {
        $quarters = collect(Classwork::QUARTERS)
            ->map(fn($name, $key) => ['id' => $key, 'name' => $name])
            ->values();

        return response()->json(['result' => true, 'quarters' => $quarters], 200);
    }

    public function facultyList(Request $request)
    {
        $faculties = Faculties::get();
        return response()->json(['result' => true, 'faculties' =>  $faculties], 200);
    }

    public function studentList()
    {
        $students = Students::orderBy('id', 'ASC')->get();
        return response()->json(['result' => true, 'students' =>  $students], 200);
    }

    public function studentEmailList($id)
    {
        $emails = GroupDetails::join('students',  'students.id', '=',  'group_details.student_id')->where('group_id', $id)->get();
        return response()->json(['result' => true, 'emails' =>  $emails], 200);
    }

    public function studentSearch(Request $request)
    {
        if (!$request->keywords) {
            return response()->json(['result' => true, 'students' =>  []], 200);
        }
        $members = Students::where('fname', 'LIKE', '%' . $request->keywords . '%')->orWhere('Lname', 'LIKE', '%' . $request->keywords . '%')->orderBy('Lname', 'ASC')->get();
        $students = [];
        foreach ($members as $k) {
            // $group = GroupDetails::leftJoin('students', 'students.id', '=', 'group_details.student_id')
            //     ->leftJoin('groups', 'groups.id', '=', 'group_details.group_id')
            //     ->where('students.id', $k->id)
            //     ->first();
            // if ($group) {
            //     array_push($students,  (object)[
            //         'id' => $k->id,
            //         'name' => $k->fname . ' ' . $k->lname . ' ' . '(' . $group->group_name . ')',
            //     ]);
            // }
            // if (!$group) {
            //     array_push($students,  (object)[
            //         'id' => $k->id,
            //         'name' => $k->fname . ' ' . $k->lname,
            //     ]);
            // }
            array_push($students,  (object)[
                'id' => $k->id,
                'name' => $k->fname . ' ' . $k->lname,
            ]);
        }
        return response()->json(['result' => true, 'students' =>  $students], 200);
    }

    public function facultySeacrh(Request $request)
    {
        if (!$request->keywords) {
            return response()->json(['result' => true, 'students' =>  []], 200);
        }
        $students = Students::where('fname', 'LIKE', '%' . $request->keywords . '%')->orWhere('Lname', 'LIKE', '%' . $request->keywords . '%')->orderBy('Lname', 'ASC')->get();
        return response()->json(['result' => true, 'students' =>  $students], 200);
    }

    public function profile()
    {
        $user = auth('api')->user();
        $user_id = Users::where('id', $user->id)->first();
        $profile = null;
        if ($user->role === "student") {
            $profile = Students::where('students.user_id', $user_id->id)
                ->first();
        }
        if ($user->role === "faculty") {
            $profile = Faculties::where('faculty.user_id', $user_id->id)
                ->first();
        }
        return response()->json(['result' => true, 'profile' => $profile, 'skills' => [], 'skills_array' => [], 'user' => $user_id], 200);
    }

    /**
     * Persist the signed-in user's portal appearance settings (JSON) so they
     * follow the account across devices.
     */
    public function savePortalSettings(Request $request)
    {
        $user = auth('api')->user();
        $settings = $request->input('settings', []);
        if (is_string($settings)) {
            $settings = json_decode($settings, true) ?: [];
        }
        Users::where('id', $user->id)->update(['settings' => json_encode($settings)]);

        return response()->json(['result' => true, 'settings' => $settings], 200);
    }

    public function editPersonalDetails(Request $request)
    {
        DB::beginTransaction();
        try {
            $user = auth('api')->user();
            if ($user->role === "student") {
                Students::where('id', $request->id)
                    ->update([
                        'fname' => $request->fname,
                        'lname' => $request->lname,
                        'mname' => $request->mname,
                        'dob' => $request->dob,
                        'email' => $request->email,
                        'phone' => $request->phone,
                        'address' => $request->address,
                    ]);
            }
            if ($user->role === "faculty") {
                Faculties::where('id', $request->id)
                    ->update([
                        'fname' => $request->fname,
                        'lname' => $request->lname,
                        'mname' => $request->mname,
                        'dob' => $request->dob,
                        'email' => $request->email,
                        'phone' => $request->phone,
                        'address' => $request->address,
                    ]);
            }
            DB::commit();
            return response()->json(['result' => true, 'message' => "saved!"], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['result' => false, 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the signed-in user's own profile (name, phone, address) and,
     * optionally, profile picture. Role-aware and bound to the auth user —
     * the client never passes which record to edit.
     */
    public function updateMyProfile(Request $request)
    {
        DB::beginTransaction();
        try {
            $user = auth('api')->user();
            $userRow = Users::find($user->id);
            if (!$userRow) {
                return response()->json(['result' => false, 'message' => 'User not found'], 404);
            }

            $request->validate([
                'fname' => 'required|string|max:120',
                'lname' => 'required|string|max:120',
                'image' => 'nullable|image|max:5120',
            ]);

            $fields = [
                'fname'   => $request->fname,
                'lname'   => $request->lname,
                'mname'   => $request->mname,
                'phone'   => $request->phone,
                'address' => $request->address,
            ];
            // Drop nulls so empty optional inputs don't wipe existing values.
            $fields = array_filter($fields, fn($v) => $v !== null);

            if ($userRow->role === 'student') {
                Students::where('user_id', $userRow->id)->update($fields);
            } elseif ($userRow->role === 'faculty') {
                Faculties::where('user_id', $userRow->id)->update($fields);
            }

            // Profile picture lives on the users table (uploads/profile).
            if ($request->hasFile('image')) {
                $image = $request->file('image');
                $fileName = "profile-" . rand() . time() . '.' . $image->getClientOriginalExtension();
                $existing = trim((string) $userRow->image);
                if ($existing !== '') {
                    $fileName = $userRow->image; // overwrite in place
                }
                $image->move(public_path('uploads/profile'), $fileName);
                $userRow->image = $fileName;
                $userRow->save();
            }

            DB::commit();

            // Return the fresh profile so the client can update its cache.
            $profile = $userRow->role === 'student'
                ? Students::where('user_id', $userRow->id)->first()
                : Faculties::where('user_id', $userRow->id)->first();

            return response()->json([
                'result'  => true,
                'message' => 'Profile updated',
                'profile' => $profile,
                'user'    => $userRow,
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollback();
            return response()->json(['result' => false, 'message' => collect($e->errors())->flatten()->first()], 422);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['result' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function editSkills(Request $request)
    {
        DB::beginTransaction();
        try {
            $user = auth('api')->user();
            $skills = implode(",", $request->skills);
            if ($request->id == null) {
                Skills::create([
                    "user_id" =>  $request->user_id,
                    "skill" =>  $skills,
                ]);
            }
            if ($request->id != null) {
                Skills::where('id', $request->id)
                    ->update([
                        "user_id" =>  $request->user_id,
                        "skill" =>  $skills,
                    ]);
            }
            DB::commit();
            return response()->json(['result' => true, 'message' => "saved!"], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['result' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function updateProfile(Request $request)
    {
        DB::beginTransaction();
        try {
            // $user = auth('api')->user();
            // $skills=implode(",", $request->skills);
            // if($request->id==null){
            //     Skills::create([
            //         "user_id" =>  $request->user_id,
            //         "skill" =>  $skills,
            //     ]);
            // }
            // if($request->id!=null){
            //     Skills::where('id', $request->id)
            //         ->update([
            //             "user_id" =>  $request->user_id,
            //             "skill" =>  $skills,
            //     ]);
            // }
            $student_check = Students::where('user_id', $request->user_id)->first();
            if (!$student_check) {
                return response()->json(['result' => false, 'message' => "Data did not mactch!"], 500);
            }
            $user_check = Users::where('id', $student_check->user_id)->first();

            if ($request->hasFile('image')) {
                $image = $request->file('image');
                $image_name =  $image->getClientOriginalName();
                $fileName =  "profile-" . rand() . time() . '.' . $image->getClientOriginalExtension();
                $var_image = trim($user_check->image);
                if (isset($var_image) === true && $var_image !== '') {
                    $fileName = $user_check->image;
                }
                $image->move(public_path('uploads/profile'), $fileName);
                $user = new Users();
                $user->exists = true;
                $user->id = $user_check->id;
                $user->image = $fileName;
                $user->save();
            }
            DB::commit();
            return response()->json(['result' => true, 'message' => "saved!"], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['result' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function editAbout(Request $request)
    {
        DB::beginTransaction();
        try {
            $user = auth('api')->user();
            if ($user->role === "student") {
                Students::where('id', $request->id)
                    ->update([
                        'about' => $request->about,
                    ]);
            }
            if ($user->role === "faculty") {
                Faculties::where('id', $request->id)
                    ->update([
                        'about' => $request->about,
                    ]);
            }
            DB::commit();
            return response()->json(['result' => true, 'message' => "saved!"], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['result' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function editPassword(Request $request)
    {
        DB::beginTransaction();
        $user = Users::where('id', $request->user_id)->first();
        if (password_verify($request->user_curr_pass, $user->password)) {
            try {
                $data = Users::find($request->user_id);
                $data->password    = bcrypt($request->new_pass);
                $data->save();
                DB::commit();
                return response()->json(['success' => true, 'message' => "Saved"], 200);
            } catch (\Illuminate\Database\QueryException $ex) {
                return response()->json(['success' => false, 'message' => $ex->getMessage()], 500);
            }
        }
        if (!password_verify($request->user_curr_pass, $user->password)) {
            return 'wrongPass';
        }
    }

    function fetchStudentOld(Request $request)
    {
        $user = auth('api')->user();
        $faculty = Faculties::where('user_id', $user->id)->firstOrFail();
        $settings = Settings::first();
        if (!isset($settings)) {
            return response()->json([], 200);
        }

        $students = [];
        // try {
        //     $device = Device::where('device_name', $request->device_name)->firstOrFail();
        // } catch (ModelNotFoundException $e) {
        //     return response()->json(['message' => 'Device is not registered'], 404);
        // }
        $classrooms = Classroom::where('faculty_id', $faculty->id)->with(['students.student.user', 'sy', 'subject', 'faculty' => function ($query) {
            $query->select('id', 'fname', 'lname', 'mname');
        }])
            // ->where('device_id', $device->id)
            ->where('sy_id', $settings->sy_id)
            ->get();
        // dd($classrooms);
        foreach ($classrooms as $classroom) {
            foreach ($classroom->students as $student) {
                if (isset($student->student->attendance_profile)) {
                    $students[] = $student;
                }
            }
        }
        $students = collect($students)->unique('student_id')->values();
        //dd($students);
        return response()->json(['classrooms' => $classrooms, 'students' => $students], 200);
    }

    function fetchStudent(Request $request)
    {
        $user = auth('api')->user();
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $faculty = Faculties::where('user_id', $user->id)->first();
        if (!$faculty) {
            return response()->json(['message' => 'Faculty profile not found for this account.'], 403);
        }

        $settings = Settings::first();
        if (!isset($settings)) {
            return response()->json([], 200);
        }

        $students = [];
        $classrooms = Classroom::with(['students.student.user', 'sy', 'subject', 'faculty' => function ($query) {
            $query->select('id', 'fname', 'lname', 'mname');
        }])
            // ->where('device_id', $device->id)
            ->where('faculty_id', $faculty->id)
            ->where('sy_id', $settings->sy_id)
            ->get();
        // dd($classrooms);
        foreach ($classrooms as $classroom) {
            foreach ($classroom->students as $student) {
                if (isset($student->student->attendance_profile)) {
                    $students[] = $student;
                }
            }
        }
        $students = collect($students)->unique('student_id')->values();
        //dd($students);
        return response()->json(['classrooms' => $classrooms, 'students' => $students], 200);
    }

    public function updateSettings(Request $request)
    {
        // Validate the incoming request data
        $validatedData = $request->validate([
            'sy_id' => 'required|integer',
            'quarter' => 'required|in:first,second,third',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
        ]);

        // Get the first (and only) settings record or create a new one
        $settings = Settings::firstOrCreate([]);

        // Update the values
        $settings->update([
            'sy_id' => $validatedData['sy_id'],
            'quarter' => $validatedData['quarter'],
            'start_date' => $validatedData['start_date'] ?? null,
            'end_date' => $validatedData['end_date'] ?? null,
        ]);

        return response()->json([
            'message' => 'Settings updated successfully',
            'settings' => $settings
        ]);
    }

    public function storeSubject(Request $request)
    {
        DB::beginTransaction();
        try {
            if (isset($request->id)) {
                try {
                    Subjects::where('id', $request->id)
                        ->update([
                            "subject_name" => $request->subject_name,
                            "subject_code" => $request->subject_code,
                            "grade_level_id" => $request->grade_level_id,
                            "ww_weight" => $request->ww_weight ?? 40,
                            "pt_weight" => $request->pt_weight ?? 40,
                            "qa_weight" => $request->qa_weight ?? 20,
                        ]);
                    DB::commit();
                    return 'updated';
                } catch (\Exception $e) {
                    DB::rollback();
                    return response()->json(['result' => false, 'message' => $e->getMessage()], 400);
                }
            }
            Subjects::create([
                "subject_name" => $request->subject_name,
                "subject_code" => $request->subject_code,
                "grade_level_id" => $request->grade_level_id,
                "ww_weight" => $request->ww_weight ?? 40,
                "pt_weight" => $request->pt_weight ?? 40,
                "qa_weight" => $request->qa_weight ?? 20,
                "description" => "",
            ]);
            DB::commit();
            return 'created';
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['result' => false, 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * Paginated learning areas for the admin Subjects page.
     */
    public function getSubjects(Request $request)
    {
        $page    = max((int) $request->input('page', 0), 0) + 1;
        // The page defaults to 10 rows; without a floor here an absent
        // per_page produced "LIMIT 0," and a SQL syntax error.
        $perPage = max((int) $request->input('per_page', 10), 1);
        $keyword = trim((string) $request->input('keyword', ''));

        $query = Subjects::query()
            ->when($keyword !== '', function ($q) use ($keyword) {
                // Bound as a parameter — the keyword is user input.
                $q->whereRaw('CONCAT(subject_name, subject_code) LIKE ?', ["%{$keyword}%"]);
            });

        $total = (clone $query)->count();

        $subjects = $query
            ->orderBy('subject_name')
            ->offset(($page - 1) * $perPage)
            ->limit($perPage)
            ->get();

        return response()->json([
            'total'    => $total,
            'per_page' => $perPage,
            'page'     => $page,
            'subjects' => $subjects,
        ], 200);
    }

}
