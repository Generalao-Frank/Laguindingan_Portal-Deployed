<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Classroom;
use App\Models\Faculties;
use App\Models\ClassroomStudent;
use App\Models\Attendance;
use App\Models\Students;
use Illuminate\Support\Str;
use App\Models\Settings;
use App\Models\Topics;
use App\Models\Links;
use App\Models\Attachment;
use App\Models\Classwork;
use App\Models\Activity;
use App\Models\ClassworkScores;
use App\Models\Subjects;
use App\Models\StudentSubmission;
use App\Models\ClassworkPrivateMessage;
use Illuminate\Validation\Rule;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\AcademicRecords;
use App\Models\AcademicRecordDetails;
use App\Models\ClassQuiz;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use DB;
use App\Helpers\GradeHelper;
use App\Models\User;
use App\Services\ClassroomRoster;
use Carbon\Carbon;


class ClassroomController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        $settings = Settings::orderBy('id', 'DESC')->first();
        if (!isset($settings)) {
            return response()->json([
                'success' => false,
                'message' => 'No setting available'
            ], 404); // HTTP 404 Not Found
        }
        $user = auth('api')->user();
        $classroom = [];
        if ($user->role === 'faculty') {
            $faculty = Faculties::where('user_id', $user->id)->firstOrFail();
            $classroom = Classroom::withCount([
                'students',
                'classworks',
                'publishedClassworks',
                'topics',
            ])
                ->with(['faculty.user', 'sy', 'subject', 'students', 'section.gradeLevel'])
                ->where('faculty_id', $faculty->id)
                ->where('sy_id', $settings->sy_id)
                ->latest()
                ->get()
                ->map(function ($class) use ($user) {
                    // enrich students
                    $class->students = $class->students->map(function ($s) {
                        $student = Students::where('id', $s->student_id)->first();
                        $user = User::find($student->user_id);
                        $s->student_model = $student;
                        $s->user = $user;
                        return $s;
                    });



                    return $class;
                });
        }
        if ($user->role === 'student') {
            $student = Students::where('user_id', $user->id)->first();

            if (!$student) {
                return collect(); // or handle the case when student doesn't exist
            }
            // $query->where('student_id', $student->id); // Only load this specific student

            $classroom = Classroom::withCount([
                'students',
                'classworks',
                'publishedClassworks',
                'topics',
            ])
                ->with(['faculty.user', 'sy', 'subject', 'students', 'section.gradeLevel'])
                ->whereHas('students', fn($q) => $q->where('student_id', $student->id))
                ->where('sy_id', $settings->sy_id)
                ->latest()
                ->get()
                ->map(function ($class) use ($user) {
                    $class->students = $class->students->map(function ($s) {
                        $student = Students::find($s->student_id);
                        $user = User::find($student->user_id);
                        $s->student_model = $student;
                        $s->user = $user;
                        return $s;
                    });



                    return $class;
                });
        }


        return response()->json($classroom);
    }

    /**
     * Aggregated, real-data overview for the faculty dashboard.
     * Powers the attendance snapshot, grading queue, submission charts,
     * engagement / at-risk panels and active face-attendance sessions.
     */
    public function dashboardOverview()
    {
        $user = auth('api')->user();

        if ($user->role !== 'faculty') {
            return response()->json(['message' => 'Only faculty may access this overview.'], 403);
        }

        $settings = Settings::orderBy('id', 'DESC')->first();
        if (!$settings) {
            return response()->json(['message' => 'No setting available'], 404);
        }

        $faculty = Faculties::where('user_id', $user->id)->firstOrFail();

        $classrooms = Classroom::with('subject')
            ->where('faculty_id', $faculty->id)
            ->where('sy_id', $settings->sy_id)
            ->get();

        $classIds = $classrooms->pluck('id');

        // label helpers keyed by class id
        $classMeta = $classrooms->mapWithKeys(function ($c) {
            return [$c->id => [
                'title' => $c->class_name ?: 'Untitled classroom',
                'code'  => optional($c->subject)->subject_code ?: 'NO-CODE',
                'slug'  => $c->slug,
            ]];
        });

        // roster size per class (for attendance-rate context)
        $rosterByClass = ClassroomStudent::whereIn('class_id', $classIds)
            ->selectRaw('class_id, COUNT(*) as c')
            ->groupBy('class_id')
            ->pluck('c', 'class_id');
        $totalStudents = (int) $rosterByClass->sum();

        /* ── Attendance: today ─────────────────────────────────────────── */
        $todayRow = Attendance::whereIn('class_id', $classIds)
            ->whereDate('date_time', Carbon::today())
            ->selectRaw("
                SUM(status = 'present') as present,
                SUM(status = 'late')    as late,
                SUM(status = 'absent')  as absent,
                COUNT(*)                as total
            ")->first();

        $tPresent = (int) ($todayRow->present ?? 0);
        $tLate    = (int) ($todayRow->late ?? 0);
        $tAbsent  = (int) ($todayRow->absent ?? 0);
        $tTotal   = (int) ($todayRow->total ?? 0);
        $todayRate = $tTotal > 0 ? round((($tPresent + $tLate) / $tTotal) * 100) : 0;

        // per-class breakdown for today
        $todayPerClass = Attendance::whereIn('class_id', $classIds)
            ->whereDate('date_time', Carbon::today())
            ->selectRaw("
                class_id,
                SUM(status = 'present') as present,
                SUM(status = 'late')    as late,
                SUM(status = 'absent')  as absent,
                COUNT(*)                as total
            ")
            ->groupBy('class_id')
            ->get()
            ->map(function ($r) use ($classMeta) {
                $meta = $classMeta[$r->class_id] ?? ['title' => 'Class', 'code' => '', 'slug' => null];
                return [
                    'label'   => $meta['code'] ?: $meta['title'],
                    'title'   => $meta['title'],
                    'slug'    => $meta['slug'],
                    'present' => (int) $r->present,
                    'late'    => (int) $r->late,
                    'absent'  => (int) $r->absent,
                    'total'   => (int) $r->total,
                ];
            })->values();

        /* ── Attendance: 14-day trend ──────────────────────────────────── */
        $trendRows = Attendance::whereIn('class_id', $classIds)
            ->where('date_time', '>=', Carbon::today()->subDays(13)->startOfDay())
            ->selectRaw("
                DATE(date_time) as d,
                SUM(status = 'present') as present,
                SUM(status = 'late')    as late,
                COUNT(*)                as total
            ")
            ->groupBy('d')
            ->orderBy('d')
            ->get()
            ->keyBy('d');

        $trend = collect(range(13, 0))->map(function ($back) use ($trendRows) {
            $day = Carbon::today()->subDays($back);
            $key = $day->format('Y-m-d');
            $row = $trendRows->get($key);
            $total = (int) ($row->total ?? 0);
            $attended = (int) (($row->present ?? 0) + ($row->late ?? 0));
            return [
                'date'  => $key,
                'label' => $day->format('M j'),
                'rate'  => $total > 0 ? round(($attended / $total) * 100) : 0,
                'total' => $total,
            ];
        })->values();

        /* ── Classwork + grading ───────────────────────────────────────── */
        $classworks = Classwork::whereIn('class_id', $classIds)
            ->get(['id', 'class_id', 'published']);
        $cwIds = $classworks->pluck('id');
        $cwToClass = $classworks->pluck('class_id', 'id');
        $publishedCount = (int) $classworks->where('published', 1)->count();
        $draftCount = (int) $classworks->where('published', 0)->count();

        $scores = ClassworkScores::whereIn('classwork_id', $cwIds)
            ->get(['classwork_id', 'status', 'submitted_at']);

        // fold scores into per-class buckets
        $buckets = [];
        foreach ($classIds as $cid) {
            $buckets[$cid] = ['submitted' => 0, 'ungraded' => 0, 'graded' => 0];
        }
        foreach ($scores as $s) {
            $cid = $cwToClass[$s->classwork_id] ?? null;
            if ($cid === null || !isset($buckets[$cid])) continue;
            if (in_array($s->status, ['turned_in', 'graded', 'returned'])) {
                $buckets[$cid]['submitted']++;
            }
            if ($s->status === 'turned_in') $buckets[$cid]['ungraded']++;
            if (in_array($s->status, ['graded', 'returned'])) $buckets[$cid]['graded']++;
        }

        $ungradedTotal = 0;
        $gradingQueue = [];
        $submissionsPerClass = [];
        $engagementPerClass = [];
        $atRisk = [];

        foreach ($classIds as $cid) {
            $meta = $classMeta[$cid];
            $b = $buckets[$cid];
            $ungradedTotal += $b['ungraded'];

            if ($b['ungraded'] > 0) {
                $gradingQueue[] = [
                    'label'    => $meta['code'] ?: $meta['title'],
                    'title'    => $meta['title'],
                    'slug'     => $meta['slug'],
                    'ungraded' => $b['ungraded'],
                ];
            }

            $submissionsPerClass[] = [
                'label' => $meta['code'] ?: $meta['title'],
                'value' => $b['submitted'],
            ];

            $completion = $b['submitted'] > 0
                ? round(($b['graded'] / $b['submitted']) * 100)
                : 0;
            $engagementPerClass[] = [
                'label' => $meta['code'] ?: $meta['title'],
                'value' => $completion,
            ];

            if ($b['ungraded'] > 0 && $completion < 50) {
                $atRisk[] = [
                    'title'      => $meta['title'],
                    'code'       => $meta['code'],
                    'slug'       => $meta['slug'],
                    'completion' => $completion,
                    'pending'    => $b['ungraded'],
                ];
            }
        }

        // sort + trim for display
        usort($gradingQueue, fn($a, $b) => $b['ungraded'] <=> $a['ungraded']);
        usort($submissionsPerClass, fn($a, $b) => $b['value'] <=> $a['value']);
        usort($atRisk, fn($a, $b) => $a['completion'] <=> $b['completion']);
        $submissionsPerClass = array_slice($submissionsPerClass, 0, 6);
        $engagementPerClass = collect($engagementPerClass)
            ->sortByDesc('value')->take(6)->values();

        /* ── Weekly submissions (last 7 days) ──────────────────────────── */
        $weeklyRows = ClassworkScores::whereIn('classwork_id', $cwIds)
            ->whereNotNull('submitted_at')
            ->where('submitted_at', '>=', Carbon::today()->subDays(6)->startOfDay())
            ->selectRaw('DATE(submitted_at) as d, COUNT(*) as c')
            ->groupBy('d')
            ->pluck('c', 'd');

        $weekly = collect(range(6, 0))->map(function ($back) use ($weeklyRows) {
            $day = Carbon::today()->subDays($back);
            return [
                'label' => $day->format('D'),
                'value' => (int) ($weeklyRows[$day->format('Y-m-d')] ?? 0),
            ];
        })->values();

        /* ── Overall completion ────────────────────────────────────────── */
        $totalSubmitted = array_sum(array_column($buckets, 'submitted'));
        $totalGraded = array_sum(array_column($buckets, 'graded'));
        $overallCompletion = $totalSubmitted > 0
            ? round(($totalGraded / $totalSubmitted) * 100)
            : 0;

        /* ── Upcoming deadlines (real due dates) ───────────────────────── */
        $upcoming = Classwork::whereIn('class_id', $classIds)
            ->whereNotNull('due_date')
            ->where('due_date', '>=', Carbon::today())
            ->orderBy('due_date')
            ->take(5)
            ->get(['id', 'class_id', 'title', 'due_date'])
            ->map(function ($cw) use ($classMeta) {
                $meta = $classMeta[$cw->class_id] ?? ['title' => 'Class', 'code' => '', 'slug' => null];
                return [
                    'title'   => $cw->title,
                    'subject' => $meta['code'] ?: $meta['title'],
                    'slug'    => $meta['slug'],
                    'due'     => $cw->due_date ? Carbon::parse($cw->due_date)->toIso8601String() : null,
                ];
            })->values();


        return response()->json([
            'attendance' => [
                'today' => [
                    'present'  => $tPresent,
                    'late'     => $tLate,
                    'absent'   => $tAbsent,
                    'total'    => $tTotal,
                    'rate'     => $todayRate,
                    'sessions' => $todayPerClass->count(),
                ],
                'per_class' => $todayPerClass,
                'trend'     => $trend,
            ],
            'grading' => [
                'ungraded_total' => $ungradedTotal,
                'queue'          => array_slice($gradingQueue, 0, 6),
            ],
            'submissions' => [
                'per_class' => $submissionsPerClass,
                'weekly'    => $weekly,
            ],
            'classwork' => [
                'total'     => (int) $classworks->count(),
                'published' => $publishedCount,
                'draft'     => $draftCount,
            ],
            'engagement'          => $engagementPerClass,
            'overall_completion'  => $overallCompletion,
            'at_risk'             => array_slice($atRisk, 0, 5),
            'upcoming'            => $upcoming,
            'roster_total'        => $totalStudents,
        ]);
    }

    public function getClassroomArchive()
    {
        $settings = Settings::orderBy('id', 'DESC')->first();
        if (!$settings) {
            return response()->json([
                'success' => false,
                'message' => 'No setting available'
            ], 404);
        }

        $user = auth('api')->user();
        $classrooms = [];

        if ($user->role === 'faculty') {
            $faculty = Faculties::where('user_id', $user->id)->firstOrFail();
            $classrooms = Classroom::withCount('students')
                ->with(['faculty.user', 'sy', 'subject', 'students', 'section.gradeLevel'])
                ->where('faculty_id', $faculty->id)
                ->where(function ($query) use ($settings) {
                    $query->where('sy_id', '!=', $settings->sy_id)
                        ->orWhere('quarter', '!=', $settings->quarter);
                })
                ->latest()
                ->get()
                ->map(function ($class) use ($user) {
                    $class->students = $class->students->map(function ($s) {
                        $student = Students::where('id', $s->student_id)->first();
                        $user = User::find($student->user_id);
                        $s->student_model = $student;
                        $s->user = $user;
                        return $s;
                    });

                    return $class;
                });
        }

        if ($user->role === 'student') {
            $student = Students::where('user_id', $user->id)->first();

            if (!$student) {
                return response()->json([]);
            }

            $classrooms = Classroom::withCount('students')
                ->with(['faculty.user', 'sy', 'subject', 'students', 'section.gradeLevel'])
                ->whereHas('students', fn($q) => $q->where('student_id', $student->id))
                ->where(function ($query) use ($settings) {
                    $query->where('sy_id', '!=', $settings->sy_id)
                        ->orWhere('quarter', '!=', $settings->quarter);
                })
                ->latest()
                ->get()
                ->map(function ($class) use ($user) {
                    $class->students = $class->students->map(function ($s) {
                        $student = Students::find($s->student_id);
                        $user = User::find($student->user_id);
                        $s->student_model = $student;
                        $s->user = $user;
                        return $s;
                    });

                    return $class;
                });
        }

        // Group archived classrooms by school year, then by quarter.
        $groupedData = [];

        foreach ($classrooms as $classroom) {
            $yearLabel = $classroom->sy->year . '-' . $classroom->sy->year2;
            $quarterLabel = Classwork::QUARTERS[$classroom->quarter] ?? '1st Quarter';

            if (!isset($groupedData[$yearLabel])) {
                $groupedData[$yearLabel] = [
                    'year' => $yearLabel,
                    'quarters' => []
                ];
            }

            $quarterExists = false;
            foreach ($groupedData[$yearLabel]['quarters'] as &$existingQuarter) {
                if ($existingQuarter['name'] === $quarterLabel) {
                    $existingQuarter['classrooms'][] = $this->formatArchiveClassroom($classroom);
                    $quarterExists = true;
                    break;
                }
            }

            if (!$quarterExists) {
                $groupedData[$yearLabel]['quarters'][] = [
                    'name' => $quarterLabel,
                    'classrooms' => [$this->formatArchiveClassroom($classroom)]
                ];
            }
        }

        // Convert to indexed array
        $result = array_values($groupedData);

        return response()->json($result);
    }

    private function formatClassroom($classroom)
    {
        return [
            'id' => $classroom->id,
            'subject' => $classroom->subject,
            'class_name' => $classroom->class_name,
            'section' => $classroom->section?->name,
            'grade_level' => $classroom->section?->gradeLevel?->name,
            'quarter' => $classroom->quarter,
            'slug' => $classroom->slug,
            'students_count' => $classroom->students_count,
        ];
    }

    private function formatArchiveClassroom($classroom)
    {
        return [
            'id' => $classroom->id,
            'subject' => $classroom->subject?->subject_name ?? 'N/A',
            'class_name' => $classroom->class_name,
            'section' => $classroom->section?->name,
            'grade_level' => $classroom->section?->gradeLevel?->name,
            'quarter' => $classroom->quarter,
            'slug' => $classroom->slug,
            'students_count' => $classroom->students_count,
            'background_image' => $classroom->background_image ?? null,
            'faculty' => $classroom->faculty,
            'students' => $classroom->students,
            'notifications' => $classroom->notifications,
        ];
    }


    public function store(Request $request)
    {
        $settings = Settings::with(['sy'])->orderBy('id', 'DESC')->first();
        if (!isset($settings)) {
            return response()->json([
                'success' => false,
                'message' => 'No setting available'
            ], 404);
        }

        $user = auth('api')->user();
        $faculty = Faculties::where('user_id', $user->id)->firstOrFail();

        $data = $request->validate([
            'id'         => 'nullable|integer|exists:classroom,id',
            'subject_id' => 'required|integer|exists:subjects,id',
            'section_id' => 'nullable|integer|exists:sections,id',
            'class_name' => 'required|string|max:255',
            'ww_weight'  => 'nullable|integer|min:0|max:100',
            'pt_weight'  => 'nullable|integer|min:0|max:100',
            'qa_weight'  => 'nullable|integer|min:0|max:100',
        ]);

        // A partially-specified split would silently skew every grade, so the
        // three weights are only accepted together and only if they total 100.
        $weights = $this->validatedWeights($data);

        $attributes = [
            'sy_id'      => $settings->sy_id,
            'faculty_id' => $faculty->id,
            'subject_id' => $data['subject_id'],
            'section_id' => $data['section_id'] ?? null,
            'class_name' => $data['class_name'],
            'quarter'    => $settings->quarter ?? 'first',
        ] + $weights;

        if (!empty($data['id'])) {
            Classroom::findOrFail($data['id'])->update($attributes);

            return response()->json(['success' => true, 'message' => "updated"], 200);
        }

         // ── DUPLICATE CHECK ──
    $duplicateQuery = Classroom::where('sy_id', $settings->sy_id)
        ->where('faculty_id', $faculty->id)
        ->where('subject_id', $data['subject_id'])
        ->where('quarter', $settings->quarter ?? 'first');

    if (empty($data['section_id'])) {
        $duplicateQuery->whereNull('section_id');
    } else {
        $duplicateQuery->where('section_id', $data['section_id']);
    }

    $duplicate = $duplicateQuery->first();

    if ($duplicate) {
        return response()->json([
            'success' => false,
            'message' => 'This classroom already exists for this school year and quarter.',
            'existing_id' => $duplicate->id,
            'existing_slug' => $duplicate->slug,
        ], 422);
    }

    

        $baseSlug = Str::slug($settings->sy->year . '-' . $settings->sy->year2 . '-' . $data['class_name']);
        $slug = $baseSlug;
        $counter = 1;
        while (Classroom::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '_v' . $counter;
            $counter++;
        }

 // A new class starts empty — admin assigns its learners afterwards.
try {
    Classroom::create($attributes + ['slug' => $slug]);
} catch (\Illuminate\Database\QueryException $e) {
    // MySQL duplicate entry error code = 1062
    // SQLSTATE = 23000
    // Check both para sigurado
    $isDuplicate = ($e->errorInfo[1] ?? null) === 1062
        || $e->getCode() === '23000'
        || $e->getCode() === 23000;

    if ($isDuplicate) {
        return response()->json([
            'success' => false,
            'message' => 'This classroom already exists for this school year and quarter.',
        ], 422);
    }
    throw $e;
}

return response()->json(['success' => true, 'message' => "created"], 200);
    }

    /**
     * Accept a class-record weight override only when all three are given and
     * they add up to 100; otherwise fall back to the subject's defaults.
     *
     * @return array{ww_weight?: int, pt_weight?: int, qa_weight?: int}
     */
    private function validatedWeights(array $data): array
    {
        $ww = $data['ww_weight'] ?? null;
        $pt = $data['pt_weight'] ?? null;
        $qa = $data['qa_weight'] ?? null;

        if ($ww === null || $pt === null || $qa === null) {
            return ['ww_weight' => null, 'pt_weight' => null, 'qa_weight' => null];
        }

        if ((int) $ww + (int) $pt + (int) $qa !== 100) {
            abort(response()->json([
                'success' => false,
                'message' => 'Written Works, Performance Tasks and Quarterly Assessment must total 100%.',
            ], 422));
        }

        return ['ww_weight' => (int) $ww, 'pt_weight' => (int) $pt, 'qa_weight' => (int) $qa];
    }

    /**
     * Rosters are an admin responsibility — a teacher can't add or drop a
     * learner, they change section assignment instead. Returns a 403 response
     * for anyone but admin, or null when the caller may proceed.
     */
    private function denyNonAdminRosterEdit()
    {
        if ((auth('api')->user()->role ?? null) === 'admin') {
            return null;
        }

        return response()->json([
            'success' => false,
            'message' => 'Only an administrator can change a class roster. Assign the learner to the section instead.',
        ], 403);
    }

    public function storeClassroomStudents(Request $request)
    {
        if ($denied = $this->denyNonAdminRosterEdit()) {
            return $denied;
        }

        DB::beginTransaction();
        try {
            $class_id = getClassId($request->class_id);
            foreach ($request->students as $student) {
                // Check if the combination already exists
                $student_name = Students::where('id', $student['value'])->first();
                $exists = ClassroomStudent::where('class_id', $class_id)
                    ->where('student_id', $student['value'])
                    ->exists();

                if (!$exists) {
                    ClassroomStudent::create([
                        "class_id" => $class_id,
                        "student_id" => $student['value'],
                    ]);
                }
            }

            DB::commit();
            return response()->json(['success' => true, 'message' => "created"], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }


    public function classroomStudents($slug)
    {
        $id = getClassId($slug);

        $students = ClassroomStudent::with('student.user', 'student.section', 'student.gradeLevel')
            ->where('class_id', $id)
            ->orderBy(
                Students::select('lname')
                    ->whereColumn('students.id', 'classroom_students.student_id')
                    ->limit(1),
                'asc'
            )
            ->get();

        return response()->json($students);
    }

    /* =====================================================================
     | CLASSROOM ACTIVITY FEED — paginated for infinite scroll
     ===================================================================== */

    public function classroomActivities($slug)
    {
        $classId = getClassId($slug);
        $user    = auth('api')->user();
        $perPage = (int) request('per_page', 15);
        $type    = request('type');

        $role    = $user->role ?? null;
        $userKey = null;
        if ($role === 'student') {
            $sid = optional(\App\Models\Students::where('user_id', $user->id)->first())->id;
            if ($sid) $userKey = 'student:' . $sid;
        }

        $activities = \App\Models\Activity::with(['student', 'user'])
            ->where('class_id', $classId)
            ->visibleTo($role, $userKey)
            ->when($type && $type !== 'ALL', fn($q) => $q->where('type', $type))
            ->latest()
            ->paginate($perPage);

        // shape items for the timeline UI
        $activities->getCollection()->transform(function ($a) {
            $name = $a->student
                ? trim(($a->student->fname ?? '') . ' ' . ($a->student->lname ?? ''))
                : null;
            return [
                'id'          => $a->id,
                'type'        => $a->type,
                'title'       => $a->title,
                'description' => $a->description,
                'actor'       => $name,
                'meta'        => $a->meta,
                'created_at'  => $a->created_at,
            ];
        });

        return response()->json($activities);
    }

    /* =====================================================================
     | STUDENT SELF-SERVICE — mobile "My Profile" overview & activity feed
     ===================================================================== */

    /**
     * Rich profile for the currently authenticated student (mobile).
     * Reuses the same computation as the faculty-facing studentProfile().
     */
    public function myProfile(Request $request)
    {
        $user = auth('api')->user();
        $student = Students::where('user_id', $user->id)->first();

        if (!$student) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        // Optional ?class=<slug> → include the per-class `current` block
        // (attendance + grade breakdown + rank) for the class overview screen.
        $classSlug = $request->get('class') ?: null;

        return $this->studentProfile($student->id, $classSlug);
    }

    /**
     * Paginated activity feed for the current student across all their classes.
     */
  public function myActivities()
{
    $user    = auth('api')->user();
    $student = Students::where('user_id', $user->id)->first();

    if (!$student) {
        return response()->json(['message' => 'Student profile not found'], 404);
    }

    // ✅ KUNIN ANG MGA CLASS ID NA KINA-ENROLLAN NG STUDENT
    $enrolledClassIds = \App\Models\ClassroomStudent::where('student_id', $student->id)
        ->pluck('class_id');

    $perPage = (int) request('per_page', 15);
    $type    = request('type');

    $activities = \App\Models\Activity::with(['classroom.subject'])
        ->where(function ($q) use ($student, $enrolledClassIds) {
            // 1. Kunin kung para sa kanya (specific)
            $q->where('student_id', $student->id)
              // 2. O kaya ay pang-lahat (null) PERO naka-enroll siya sa class na 'yon
              ->orWhere(function ($subQ) use ($enrolledClassIds) {
                  $subQ->whereNull('student_id')
                       ->whereIn('class_id', $enrolledClassIds);
              });
        })
        ->when($type && $type !== 'ALL', fn($q) => $q->where('type', $type))
        ->latest()
        ->paginate($perPage);

    $activities->getCollection()->transform(function ($a) {
        $class = $a->classroom;
        return [
            'id'          => $a->id,
            'type'        => $a->type,
            'title'       => $a->title,
            'description' => $a->description,
            'class_name'  => $class
                ? ($class->subject->subject_name ?? $class->class_name ?? null)
                : null,
            'class_code'  => $class && $class->subject ? $class->subject->subject_code : null,
             'class_slug'  => $class ? $class->slug : null,
            'meta'        => $a->meta,
            'is_read'     => (bool) $a->is_read,
            'created_at'  => $a->created_at,
        ];
    });

    return response()->json($activities);
}

    public function myActivity($id)
    {
        $user    = auth('api')->user();
        $student = Students::where('user_id', $user->id)->first();

        if (!$student) {
            return response()->json(['message' => 'Student profile not found'], 404);
        }

        $activity = \App\Models\Activity::with([
            'classroom.subject',
            'classroom.section',
            'classroom.faculty',
        ])
            ->where('student_id', $student->id)
            ->find($id);

        if (!$activity) {
            return response()->json(['message' => 'Activity not found'], 404);
        }

        $class   = $activity->classroom;
        $faculty = $class?->faculty;

        return response()->json([
            'id'          => $activity->id,
            'type'        => $activity->type,
            'title'       => $activity->title,
            'description' => $activity->description,
            'meta'        => $activity->meta,
            'created_at'  => $activity->created_at,
            'classroom'   => $class ? [
                'id'           => $class->id,
                'slug'         => $class->slug,
                'class_name'   => $class->class_name,
                'subject_name' => $class->subject?->subject_name,
                'subject_code' => $class->subject?->subject_code,
                'section'      => $class->section?->name,
                'teacher'      => $faculty
                    ? trim(($faculty->fname ?? '') . ' ' . ($faculty->lname ?? ''))
                    : null,
                'day'          => $class->day,
                'time_in'      => $class->time_in,
                'time_out'     => $class->time_out,
                'room'         => $class->room ?? $class->room_no ?? null,
            ] : null,
        ]);
    }

    /* =====================================================================
     | MY SCHOOLMATES — all students sharing at least one classroom
     ===================================================================== */

    public function mySchoolmates(Request $request)
    {
        $user    = auth('api')->user();
        $student = Students::where('user_id', $user->id)->first();

        $emptyPage = [
            'data'         => [],
            'current_page' => 1,
            'last_page'    => 1,
            'total'        => 0,
        ];

        if (!$student) {
            return response()->json($emptyPage);
        }

        $myClassIds = ClassroomStudent::where('student_id', $student->id)
            ->pluck('class_id');

        if ($myClassIds->isEmpty()) {
            return response()->json($emptyPage);
        }

        $search  = trim((string) $request->get('search', ''));
        $perPage = (int) $request->get('per_page', 15);

        // Distinct students sharing at least one of my classes (excluding me),
        // searched + ordered + paginated server-side.
        $query = Students::query()
            ->whereIn('id', function ($q) use ($myClassIds, $student) {
                $q->select('student_id')
                    ->from('classroom_students')
                    ->whereIn('class_id', $myClassIds)
                    ->where('student_id', '!=', $student->id);
            })
            ->with(['user', 'section', 'gradeLevel'])
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($qq) use ($search) {
                    $qq->where('fname', 'like', "%{$search}%")
                        ->orWhere('lname', 'like', "%{$search}%")
                        ->orWhere('lrn', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhereRaw("CONCAT(fname, ' ', lname) LIKE ?", ["%{$search}%"]);
                });
            })
            ->orderBy('lname')
            ->orderBy('fname');

        $paginated = $query->paginate($perPage);

        // Shared subjects only for the students on THIS page.
        $pageIds = $paginated->getCollection()->pluck('id');
        $sharedRows = ClassroomStudent::with('classroom.subject')
            ->whereIn('class_id', $myClassIds)
            ->whereIn('student_id', $pageIds)
            ->get()
            ->groupBy('student_id');

        $paginated->getCollection()->transform(function ($s) use ($sharedRows) {
            $group = $sharedRows->get($s->id, collect());
            return [
                'id'              => $s->id,
                'user_id'         => $s->user_id,
                'fname'           => $s->fname,
                'lname'           => $s->lname,
                'mname'           => $s->mname,
                'student_id'      => $s->lrn,
                'email'           => $s->email,
                'phone'           => $s->phone,
                'address'         => $s->address,
                'about'           => $s->about,
                'photo'           => $s->user?->image ?? null,
                'grade_level'     => $s->gradeLevel?->name ?? null,
                'section'         => $s->section?->name ?? null,
                'shared_subjects' => $group->map(function ($row) {
                    $cls = $row->classroom;
                    return [
                        'class_id'     => $cls?->id,
                        'class_name'   => $cls?->subject?->subject_name ?? $cls?->class_name ?? null,
                        'subject_code' => $cls?->subject?->subject_code ?? null,
                    ];
                })->values(),
            ];
        });

        return response()->json($paginated);
    }

    /* =====================================================================
     | MY TEACHERS — active faculty teaching in the current SY + quarter
     ===================================================================== */

     public function myInstructors(Request $request)
    {
        $user = auth('api')->user();
        $student = \App\Models\Students::where('user_id', $user->id)->first();

        $emptyPage = [
            'data'         => [],
            'current_page' => 1,
            'last_page'    => 1,
            'total'        => 0,
        ];

        if (!$student) {
            return response()->json($emptyPage);
        }

        // ✅ KUNIN ANG MGA CLASS ID NA KINA-ENROLLAN NG STUDENT
        $myClassIds = \App\Models\ClassroomStudent::where('student_id', $student->id)
            ->pluck('class_id');

        if ($myClassIds->isEmpty()) {
            return response()->json($emptyPage);
        }

        // ✅ KUNIN ANG MGA TEACHER (FACULTY IDs) NG MGA CLASS NA 'YON
        $facultyIds = \App\Models\Classroom::whereIn('id', $myClassIds)
            ->whereNotNull('faculty_id')
            ->distinct()
            ->pluck('faculty_id');

        if ($facultyIds->isEmpty()) {
            return response()->json($emptyPage);
        }

        $search  = trim((string) $request->get('search', ''));
        $perPage = (int) $request->get('per_page', 15);

        // ✅ KUNIN LANG YUNG MGA TEACHER NA NAKA-ASSIGN SA CLASSES NG STUDENT
        $query = Faculties::query()
            ->whereIn('faculty.id', $facultyIds)
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($qq) use ($search) {
                    $qq->where('fname', 'like', "%{$search}%")
                        ->orWhere('lname', 'like', "%{$search}%")
                        ->orWhereRaw("CONCAT(fname, ' ', lname) LIKE ?", ["%{$search}%"]);
                });
            })
            ->orderBy('lname')
            ->orderBy('fname');

        $paginated = $query->paginate($perPage);

        // Kunin ang photo at email ng mga teacher na ito
        $pageFacultyIds = $paginated->getCollection()->pluck('id');
        $userIds        = $paginated->getCollection()->pluck('user_id');
        $users          = User::whereIn('id', $userIds)->get()->keyBy('id');

        // Kunin ang subjects na tinuturo nila sa student
        $subjectRows = \App\Models\Classroom::with('subject')
            ->whereIn('faculty_id', $pageFacultyIds)
            ->whereIn('id', $myClassIds) // ✅ Subject na naka-link lang sa student
            ->get()
            ->groupBy('faculty_id');

        $paginated->getCollection()->transform(function ($f) use ($users, $subjectRows) {
            $u     = $users->get($f->user_id);
            $group = $subjectRows->get($f->id, collect());
            return [
                'id'              => $f->id,
                'user_id'         => $f->user_id,
                'fname'           => $f->fname,
                'lname'           => $f->lname,
                'mname'           => $f->mname,
                'position'        => 'Instructor',
                'email'           => $u?->email,
                'photo'           => $u?->image,
                'shared_subjects' => $group->map(function ($cls) {
                    return [
                        'class_id'     => $cls->id,
                        'class_name'   => $cls->subject?->subject_name ?? $cls->class_name ?? null,
                        'subject_code' => $cls->subject?->subject_code ?? null,
                    ];
                })->unique('subject_code')->values(),
            ];
        });

        return response()->json($paginated);
    }

    /* =====================================================================
     | STUDENT PROFILE — dynamic grades, attendance & subject history
     ===================================================================== */

    public function studentProfile($studentId, $classSlug = null)
    {
        $student = Students::with(['user', 'section', 'gradeLevel'])->find($studentId);

        if (!$student) {
            return response()->json(['message' => 'Student not found'], 404);
        }

        $currentClassId = $classSlug ? getClassId($classSlug) : null;

        // ── All enrollments (subjects across terms, previous + present) ──
        $enrollments = ClassroomStudent::with([
            'classroom.subject',
            'classroom.faculty',
            'classroom.sy',
        ])->where('student_id', $studentId)->get();

        $subjects = [];
        foreach ($enrollments as $en) {
            $class = $en->classroom;
            if (!$class) {
                continue;
            }

            // The DepEd final grade (60–100) doubles as the percentage, so the
            // profile matches the official class record exactly.
            $grade = $this->computeStudentClassGrade($class->id, $studentId);
            $pct = (int) ($grade ?? 0);
            $sy  = $class->sy;
            $year  = $sy->year ?? null;
            $year2 = $sy->year2 ?? null;
            $quarterLabel = Classwork::QUARTERS[$class->quarter] ?? '';
            $termLabel = $year
                ? "SY {$year}–" . substr((string) $year2, -2) . " · {$quarterLabel}"
                : $quarterLabel;

            $subjects[] = [
                'class_id'   => $class->id,
                'code'       => $class->subject->subject_code ?? '—',
                'name'       => $class->subject->subject_name
                    ?? ($class->class_name ?? 'Subject'),
                'instructor' => trim(
                    ($class->faculty->fname ?? '') . ' ' . ($class->faculty->lname ?? '')
                ) ?: '—',
                'term_key'   => ($year ?? '0') . '-' . ($class->quarter ?? ''),
                'term_label' => $termLabel,
                'current'    => $currentClassId
                    ? ((int) $class->id === (int) $currentClassId)
                    : false,
                'pct'         => $pct,
                'final_grade' => $grade !== null ? (int) $grade : null,
                'descriptor'  => GradeHelper::descriptor($grade !== null ? (int) $grade : null),
                'sy_year'     => (int) ($year ?? 0),
                'quarter'     => $class->quarter ?? '',
            ];
        }

        // ── Group by quarter ──
        $quarterOrder = ['first' => 1, 'second' => 2, 'third' => 3];
        usort($subjects, function ($a, $b) use ($quarterOrder) {
            if ($a['sy_year'] !== $b['sy_year']) {
                return $a['sy_year'] <=> $b['sy_year'];
            }
            return ($quarterOrder[$a['quarter']] ?? 9) <=> ($quarterOrder[$b['quarter']] ?? 9);
        });

        $byTerm = [];
        foreach ($subjects as $s) {
            $byTerm[$s['term_key']]['term_key']   = $s['term_key'];
            $byTerm[$s['term_key']]['term_label'] = $s['term_label'];
            $byTerm[$s['term_key']]['current']    = ($byTerm[$s['term_key']]['current'] ?? false) || $s['current'];
            $byTerm[$s['term_key']]['subjects'][]  = $s;
        }

        $subjectsByTerm = [];
        $trend = [];
        foreach ($byTerm as $term) {
            $rows = $term['subjects'];
            $graded = array_filter($rows, fn($r) => $r['pct'] > 0);
            $avgPct = count($graded)
                ? array_sum(array_column($graded, 'pct')) / count($graded)
                : 0;

            $term['pct'] = (int) round($avgPct);
            $term['descriptor'] = GradeHelper::descriptor($avgPct > 0 ? (int) round($avgPct) : null);
            $subjectsByTerm[] = $term;

            if ($avgPct > 0) {
                $trend[] = [
                    'term'  => $term['term_label'],
                    'score' => (int) round($avgPct),
                ];
            }
        }

        // ── Stats ──
        $gradedSubjects = array_filter($subjects, fn($s) => $s['pct'] > 0);

        // ── Current class detail (attendance + grade breakdown + rank) ──
        $current = null;
        $attendanceRate = null;
        if ($currentClassId) {
            $attendance = $this->studentAttendanceSummary($currentClassId, $studentId);
            $grades     = $this->studentClassGradeBreakdown($currentClassId, $studentId);
            $rank       = $this->studentClassRank($currentClassId, $studentId);
            $attendanceRate = $attendance['rate'];

            $current = [
                'class_id'   => $currentClassId,
                'attendance' => $attendance,
                'grades'     => $grades,
                'rank'       => $rank,
            ];
        }

        // overall attendance fallback (average per-class rate)
        if ($attendanceRate === null) {
            $rates = [];
            foreach ($enrollments as $en) {
                if (!$en->classroom) continue;
                $sum = $this->studentAttendanceSummary($en->classroom->id, $studentId);
                if ($sum['total'] > 0) $rates[] = $sum['rate'];
            }
            $attendanceRate = count($rates) ? (int) round(array_sum($rates) / count($rates)) : 0;
        }

        // ── Radar (from current class categories, else cumulative) ──
        $radar = $this->buildRadar(
            $current['grades']['categories'] ?? [],
            $attendanceRate,
            $cumulativePct = (int) round(
                count($gradedSubjects)
                    ? array_sum(array_column($gradedSubjects, 'pct')) / count($gradedSubjects)
                    : 0
            )
        );

        return response()->json([
            'student' => $student,
            'stats' => [
                'cumulative_pct' => $cumulativePct,
                'attendance_rate' => $attendanceRate,
                'subjects_count' => count($subjects),
                'rank' => $current['rank'] ?? null,
            ],
            'subjects_by_term' => array_values(array_reverse($subjectsByTerm)),
            'trend' => $trend,
            'radar' => $radar,
            'current' => $current,
        ]);
    }

    /**
     * Per-learner class standing as a 0–100 figure.
     *
     * Uses the SAME computation as the official class record
     * (classWorkGradesheet → generateStudentData → GradeHelper) so the value
     * shown on the learner profile matches the class record.
     */
    private function computeStudentClassPct($classId, $studentId): int
    {
        // A DepEd grade is already a 60–100 figure, so it doubles as the pct.
        return (int) ($this->computeStudentClassGrade($classId, $studentId) ?? 0);
    }

    /**
     * Sum a learner's earned and highest-possible points for one class-record
     * component in one quarter.
     *
     * `recorded` counts how many of those items the learner actually has a
     * score for, which is what tells an ungraded learner apart from a zero.
     *
     * @return array{earned: float, total: float, recorded: int}
     */
    private function componentTotals(int $classId, int $studentId, string $type, string $quarter): array
    {
        $items = Classwork::where('class_id', $classId)
            ->where('type', $type)
            ->where('quarter', $quarter)
            ->where('published', 1)
            ->with('scores')
            ->get();

        $earned   = 0.0;
        $total    = 0.0;
        $recorded = 0;

        foreach ($items as $item) {
            $total += (float) ($item->points_possible ?? 0);
            $score = collect($item->scores)->firstWhere('student_id', $studentId);

            if ($score && $score->score !== null) {
                $recorded++;
                $earned += (float) $score->score;
            }
        }

        return ['earned' => $earned, 'total' => $total, 'recorded' => $recorded];
    }

    /**
     * The full DepEd class-record breakdown for one learner in one quarter.
     */
    private function quarterGradeFor(Classroom $classroom, int $studentId, string $quarter): array
    {
        $components = [];
        foreach (Classwork::TYPE_WEIGHT_KEY as $type => $weightKey) {
            $components[$weightKey] = $this->componentTotals(
                $classroom->id,
                $studentId,
                $type,
                $quarter,
            );
        }

        return GradeHelper::quarterlyGrade($components, $classroom->weights());
    }

    /**
     * A learner's running final grade in a class — the mean of the quarterly
     * grades on record, on the DepEd 60–100 scale.
     *
     * Returns null when the class has no published classwork at all, which is
     * different from a learner who scored zero.
     */
    private function computeStudentClassGrade($classId, $studentId): ?float
    {
        $classroom = Classroom::with('subject')->find($classId);
        if (!$classroom) {
            return null;
        }

        $quarterly = [];
        foreach (Classwork::getQuarters() as $quarter) {
            $quarterly[] = $this->quarterGradeFor($classroom, (int) $studentId, $quarter)['quarterlyGrade'];
        }

        $final = GradeHelper::finalGrade($quarterly);

        return $final === null ? null : (float) $final;
    }

    private function studentClassGradeBreakdown($classId, $studentId): array
    {
        $labels = Classwork::TYPES;

        $classworks = Classwork::where('class_id', $classId)
            ->where('published', 1)
            ->orderBy('created_at')
            ->get(['id', 'title', 'type', 'points_possible']);

        $scores = ClassworkScores::where('student_id', $studentId)
            ->whereIn('classwork_id', $classworks->pluck('id'))
            ->get()
            ->keyBy('classwork_id');

        $categories = [];
        $overallEarned = 0;
        $overallTotal = 0;

        foreach ($labels as $type => $label) {
            $items = $classworks->where('type', $type)->values();
            if ($items->isEmpty()) continue;

            $catEarned = 0;
            $catTotal = 0;
            $rows = [];
            foreach ($items as $cw) {
                $pp = (float) ($cw->points_possible ?? 0);
                $sc = (float) ($scores[$cw->id]->score ?? 0);
                $rows[] = [
                    'name'  => $cw->title,
                    'score' => $sc,
                    'total' => $pp,
                ];
                $catEarned += $sc;
                $catTotal += $pp;
            }

            $catPct = $catTotal > 0 ? (int) round(($catEarned / $catTotal) * 100) : 0;
            $overallEarned += $catEarned;
            $overallTotal += $catTotal;

            $categories[] = [
                'key'     => $type,
                'label'   => $label,
                'average' => $catPct,
                'earned'  => $catEarned,
                'total'   => $catTotal,
                'items'   => $rows,
            ];
        }

        // Headline overall uses the weighted class-record grade (the
        // per-category rows above stay as an informational, unweighted split).
        $grade = $this->computeStudentClassGrade($classId, $studentId);

        return [
            'overall_pct' => (int) ($grade ?? 0),
            'final_grade' => $grade !== null ? (int) $grade : null,
            'descriptor'  => GradeHelper::descriptor($grade !== null ? (int) $grade : null),
            'categories'  => $categories,
        ];
    }

    private function studentAttendanceSummary($classId, $studentId): array
    {
        $records = Attendance::where('class_id', $classId)
            ->where('student_id', $studentId)
            ->get(['status']);

        $present = $records->where('status', 'present')->count();
        $late    = $records->where('status', 'late')->count();
        $absent  = $records->where('status', 'absent')->count();
        $total   = $records->count();
        $rate    = $total > 0 ? (int) round((($present + $late) / $total) * 100) : 0;

        return compact('present', 'late', 'absent', 'total', 'rate');
    }

    private function studentClassRank($classId, $studentId): ?int
    {
        $studentIds = ClassroomStudent::where('class_id', $classId)
            ->pluck('student_id');

        if ($studentIds->isEmpty()) {
            return null;
        }

        $ranking = $studentIds
            ->map(fn($sid) => [
                'sid' => (int) $sid,
                'pct' => $this->computeStudentClassPct($classId, $sid),
            ])
            ->sortByDesc('pct')
            ->values();

        $pos = $ranking->search(fn($r) => $r['sid'] === (int) $studentId);

        return $pos === false ? null : $pos + 1;
    }

    private function buildRadar(array $categories, int $attendanceRate, int $cumulativePct): array
    {
        $byKey = collect($categories)->keyBy('key');
        $val = fn($key, $fallback) => isset($byKey[$key])
            ? (int) $byKey[$key]['average']
            : $fallback;

        return [
            ['dim' => 'Written Works', 'value' => $val('written-work', $cumulativePct)],
            ['dim' => 'Performance Tasks', 'value' => $val('performance-task', $cumulativePct)],
            ['dim' => 'Quarterly Assessment', 'value' => $val('quarterly-assessment', $cumulativePct)],
            ['dim' => 'Attendance', 'value' => $attendanceRate],
        ];
    }


    public function classroomAttendance($slug)
    {
        $user = auth('api')->user();
        $id = getClassId($slug);
        $students = ClassroomStudent::with('student')
            ->where('class_id', $id)
            ->orderBy(
                Students::select('lname')
                    ->whereColumn('students.id', 'classroom_students.student_id')
                    ->limit(1),
                'asc'
            )
            ->get();
        $classroom = Classroom::findOrFail($id);
        $attendances = Attendance::where('class_id', $id)->get();
        if ($user->role === 'student') {
            $student_id = Students::where('user_id', $user->id)->first()?->id;
            $attendances = Attendance::where('class_id', $id)->where('student_id',  $student_id)->get();
        }
        $attendanceDates = Attendance::where('class_id', $id)
            ->selectRaw('DATE(date_time) as date_time') // Use raw query to get just the date part
            ->distinct()
            ->orderBy('date_time')
            ->pluck('date_time');


        return response()->json(['students' => $students, 'attendance_dates' => $attendanceDates, 'attendances' => $attendances, 'classroom' => $classroom]);
    }

    public function classroomAttendanceDetails($slug, $date = null)
    {
        $id = getClassId($slug);

        $attendanceQuery = Attendance::with(['student'])
            ->where('class_id', $id);

        if ($date) {
            $attendanceQuery->whereDate('date_time', $date);
        }

        $attendance = $attendanceQuery->orderBy('date_time', 'asc')->get();

        return response()->json($attendance);
    }

    public function deleteClassroomStudents(Request $request)
    {
        if ($denied = $this->denyNonAdminRosterEdit()) {
            return $denied;
        }

        $class_id = getClassId($request->id);
        $deleted = ClassroomStudent::where('class_id', $class_id)
            ->where('student_id', $request->studentId)
            ->delete();

        if ($deleted > 0) {
            return response()->json([
                'success' => true,
                'message' => 'Student removed from classroom successfully.'
            ], 200); // HTTP 200 OK
        } else {
            return response()->json([
                'success' => false,
                'message' => 'No matching student found in the classroom.'
            ], 404); // HTTP 404 Not Found
        }
    }

    public function store2222(Request $request)
    {
        // Validate the request data
        $validated = $request->validate([
            'class_id' => [
                'required',
                Rule::exists('classrooms', 'id')->where(function ($query) {
                    // Add additional conditions if needed (e.g., where('active', true))
                })
            ],
            'title' => 'required|string|max:255',
            'instructions' => 'required|string',
            'points' => 'nullable|integer|min:0|max:1000',
            'due_date' => 'required|date|after_or_equal:today',
            'topic' => 'nullable|string|max:100',
            'attachments' => 'nullable|array|max:5',
            'attachments.*' => 'file|mimes:jpg,jpeg,png,gif,pdf,doc,docx|max:10240',
            'links' => 'nullable|array|max:5',
            'links.*' => 'url|max:255'
        ]);


        // Handle file uploads
        $attachments = [];
        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $path = $file->store('classwork/attachments', 'private');
                $attachments[] = [
                    'original_name' => $file->getClientOriginalName(),
                    'path' => $path,
                    'mime_type' => $file->getClientMimeType(),
                    'size' => $file->getSize()
                ];
            }
        }

        // Create the assignment
        $assignment = Assignment::create([
            'classroom_id' => $validated['class_id'],
            'teacher_id' => auth()->id(),
            'title' => $validated['title'],
            'instructions' => clean($validated['instructions']), // Sanitize HTML
            'points' => $validated['points'] ?? 100,
            'due_date' => Carbon::parse($validated['due_date']),
            'topic' => $validated['topic'],
            'attachments' => $attachments,
            'links' => $validated['links'] ?? []
        ]);

        // Dispatch event for notifications
        event(new AssignmentCreated($assignment));

        return response()->json([
            'success' => true,
            'data' => $assignment,
            'message' => 'Assignment created successfully'
        ]);
    }

    public function storeClasswork(Request $request)
    {
        DB::beginTransaction();
        try {
            $user = auth('api')->user();
            // Resolve class ID or fail
            $class_id = getClassId($request->class_id);
            $classroom = Classroom::with([])->findOrFail($class_id);
            // Clean up empty links before validation
            $request->merge([
                'links' => array_filter($request->input('links', []))
            ]);
            // A multipart client that appends an absent id sends the strings
            // "null"/"undefined"/"" — all of which cast to 0 and then fail the
            // quizzes foreign key. Anything that isn't a real id means no quiz.
            $quiz_id = filter_var($request->quiz_id, FILTER_VALIDATE_INT);
            $quiz_id = $quiz_id > 0 ? $quiz_id : null;

            // Validate request
            $request->validate([
                'class_id' => [
                    'required',
                    function ($attribute, $value, $fail) use ($class_id) {
                        if (!$class_id || !Classroom::where('id', $class_id)->exists()) {
                            $fail('The selected class is invalid or does not exist.');
                        }
                    }
                ],
                'title' => 'required|string|max:255',
                'points' => 'nullable|integer|min:0',
                'is_published' => 'required',
                'topic' => 'nullable|max:100',
                'attachments' => 'nullable|array',
                'links' => 'nullable|array',
                'links.*' => 'url',
                'cover_image_selected' => 'nullable|string|max:255',
                'cover_image_file' => 'nullable|image|max:5120',
            ]);
            $settings = Settings::orderBy('id', 'DESC')->first();
            $baseSlug = Str::slug($settings->sy->year . '-' . $settings->sy->year2 . '-' . $request->title);
            $slug = $baseSlug;
            $counter = 1;


            // Loop to find a unique slug
            while (Classwork::where('slug', $slug)->exists()) {
                $slug = $baseSlug . '_v' . $counter;
                $counter++;
            }
            $students = ClassroomStudent::join('students', 'students.id', '=', 'classroom_students.student_id')
                ->join('users', 'users.id', '=', 'students.user_id')
                ->where('classroom_students.class_id', $class_id)
                ->select('classroom_students.student_id', 'users.id as user_id')
                ->get();


            // Same story as quiz_id above — "null" from a multipart form must
            // not be mistaken for an edit.
            $classworkId = filter_var($request->classworkId, FILTER_VALIDATE_INT);

            $classwork = $classworkId > 0 ? Classwork::find($classworkId) : null;

            if ($classwork) {
                $coverImage = $classwork->cover_image;
                $coverImageType = $request->input('cover_image_type', 'selected');

                if ($coverImageType === 'selected') {
                    $selectedCoverImage = $request->input('cover_image_selected');
                    if ($selectedCoverImage) {
                        if ($coverImage && !Str::startsWith($coverImage, ['http://', 'https://'])) {
                            $existingCoverPath = public_path('uploads/classwork/cover_image/' . $coverImage);
                            if (File::exists($existingCoverPath)) {
                                File::delete($existingCoverPath);
                            }
                        }
                        $coverImage = $selectedCoverImage;
                    }
                } elseif ($coverImageType === 'upload' && $request->hasFile('cover_image_file')) {
                    if ($coverImage && !Str::startsWith($coverImage, ['http://', 'https://'])) {
                        $existingCoverPath = public_path('uploads/classwork/cover_image/' . $coverImage);
                        if (File::exists($existingCoverPath)) {
                            File::delete($existingCoverPath);
                        }
                    }

                    $coverFile = $request->file('cover_image_file');
                    File::ensureDirectoryExists(public_path('uploads/classwork/cover_image'));
                    $coverImage = time() . '_cover_' . Str::random(8) . '.' . $coverFile->getClientOriginalExtension();
                    $coverFile->move(public_path('uploads/classwork/cover_image'), $coverImage);
                }

                $classwork->update([
                    'quiz_id' => $quiz_id,
                    'type' => $request->type,
                    'title' => $request->title,
                    'cover_image' => $coverImage,
                    'instructions' => $request->instructions,
                    'points_possible' => $request->points,
                    'due_date' => $request->due_date,
                    'topic_id' => $request->filled('topic') ? $request->topic : null,
                    'close_after_due_date' => $request->close_after_due_date === 'true' ? 1 : 0,
                    'quarter' => $request->quarter ?: $classroom->quarter,
                    'published' => $request->is_published === 'true' ? 1 : 0,
                ]);
                Links::where('classwork_id', $classwork->id)->delete();
                // Get all attachments for this classwork
                $attachments = Attachment::where('classwork_id', $classwork->id)->get();
                $nonFilesJson = $request->input('nonFiles');
                // Decode to PHP array
                $nonFiles = json_decode($nonFilesJson, true);

                foreach ($attachments as $attachment) {
                    $existsInNonFiles = false;

                    // First check if $nonFiles is an array
                    if (is_array($nonFiles)) {
                        foreach ($nonFiles as $nonFile) {
                            // Additional check if $nonFile has 'uid' key
                            if (isset($nonFile['uid']) && $attachment->id == $nonFile['uid']) {
                                $existsInNonFiles = true;
                                break;
                            }
                        }
                    }

                    // If not found in $nonFiles, delete the file
                    if (!$existsInNonFiles) {
                        $filePath = public_path('uploads/classwork/' . $attachment->file_link);

                        if (File::exists($filePath)) {
                            File::delete($filePath);
                        }
                        $attachment->delete();
                    }
                }

                // Delete all database records
                // Attachment::where('classwork_id', $classwork->id)->delete();
            } else {
                $type = $request->type;
                $quarter = $request->quarter ?: $classroom->quarter;
                $coverImage = $request->input('cover_image_selected');

                if ($request->input('cover_image_type') === 'upload' && $request->hasFile('cover_image_file')) {
                    $coverFile = $request->file('cover_image_file');
                    File::ensureDirectoryExists(public_path('uploads/classwork/cover_image'));
                    $coverImage = time() . '_cover_' . Str::random(8) . '.' . $coverFile->getClientOriginalExtension();
                    $coverFile->move(public_path('uploads/classwork/cover_image'), $coverImage);
                }

                // DepEd allows exactly one Quarterly Assessment per quarter.
                if ($type === 'quarterly-assessment') {
                    $exists = Classwork::where('class_id', $class_id)
                        ->where('type', $type)
                        ->where('quarter', $quarter)
                        ->exists();

                    if ($exists) {
                        return response()->json([
                            'success' => false,
                            'message' => 'This class already has a Quarterly Assessment for the '
                                . (Classwork::QUARTERS[$quarter] ?? $quarter) . '.',
                        ], 422);
                    }
                }
                $classwork = Classwork::create([
                    'class_id' => $class_id,
                    'quiz_id' => $quiz_id,
                    'type' => $type,
                    'slug' => $slug,
                    'title' => $request->title,
                    'cover_image' => $coverImage,
                    'instructions' => $request->instructions,
                    'points_possible' => $request->points,
                    'due_date' => $request->due_date,
                    'topic_id' => $request->filled('topic') ? $request->topic : null,
                    'close_after_due_date' => $request->close_after_due_date === 'true' ? 1 : 0,
                    'quarter' => $quarter,
                    'published' =>  $request->is_published === 'true' ? 1 : 0,
                ]);
                if ($request->is_published) {
                    foreach ($students as $student) {
                    }
                }
            }


            // Save links
            foreach ($request->links ?? [] as $link) {
                Links::create([
                    'classwork_id' => $classwork->id,
                    'link' => $link,
                ]);
            }

            if ($classwork) {
                // Save attachments
                $main_folder = $settings->sy->year . '-' . $settings->sy->year2;

                // Define the full upload path
                $uploadPath = public_path("uploads/classwork/{$main_folder}/attachment");

                // Create directory if it doesn't exist
                if (!File::isDirectory($uploadPath)) {
                    File::makeDirectory($uploadPath, 0755, true, true);
                }

                foreach ($request->file('attachment_list') ?? [] as $attachment) {
                    $extension = $attachment->getClientOriginalExtension();
                    // // Validate file (optional but recommended)

                    // if (!$attachment->isValid()) {
                    //     continue; // or handle error
                    // }

                    $fileName = now()->format('Ymd_His') . '_attachment_' . uniqid() . '.' . $extension;

                    // Move file to the directory
                    $attachment->move($uploadPath, $fileName);

                    // Create attachment record
                    Attachment::create([
                        'classwork_id' => $classwork->id,
                        'ext' => $extension,
                        'file_link' => "{$main_folder}/attachment/{$fileName}", // Store full path
                    ]);
                }
                                // ✅ IDAGDAG ITO DITO PARA SA NOTIFICATION BELL
                if ($classwork->published == 1) {
                    $typeLabel = [
                        'written-work' => 'Written Work',
                        'performance-task' => 'Performance Task',
                        'quarterly-assessment' => 'Quarterly Assessment'
                    ][$classwork->type] ?? 'Activity';

                    Activity::create([
                        'class_id'    => $class_id,
                        'student_id'  => null, // Para sa lahat ng students sa class
                        'type'        => 'classwork',
                        'title'       => 'New ' . $typeLabel . ': ' . $classwork->title,
                        'description' => 'A new ' . strtolower($typeLabel) . ' has been posted in your class.',
                        'meta'        => ['classwork_id' => $classwork->id],
                        'visible_to'  => ['student'],
                    ]);
                }

            }
            // if ($request->is_published) {
            //     event(new ClassworkSent([
            //         'id' => $classwork->slug,
            //         'class_id' => $class_id,
            //         'class_slug' => $request->class_id,
            //         'title' => "New Classwork",
            //         'message' =>  'Title: ' . $request->title,
            //         'className' =>  'Class: ' . $classroom->class_name,
            //         'time' => now()->toDateTimeString(),
            //         'type' => 'classwork',
            //     ]));
            // }

            DB::commit();
            return response()->json(['success' => true, 'message' => 'Saved successfully.'], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function deleteClasswork(Request $request)
    {
        $classworks = Classwork::find($request->id);
        $attachments = Attachment::where('classwork_id', $request->id)->get();
        DB::beginTransaction();
        try {
            foreach ($attachments ?? [] as $attachment) {
                $filePath = public_path('uploads/classwork/' . $attachment->file_link);

                if (File::exists($filePath)) {
                    File::delete($filePath);
                }
                $attachment->delete();
            }
            $classworks->delete();
            DB::commit();
            return response()->json(['success' => true, 'message' => 'deleted'], 200);
        } catch (\Exception $e) {
            DB::rollBack();
        }
    }

    public function classroomTopics($id)
    {
        $class_id = getClassId($id);
        $classroom = Classroom::with(['topics' => function ($query) {
            $query->orderBy('order', 'asc')->orderBy('created_at', 'desc');
        }])->findOrFail($class_id);

        $topics = $classroom->topics->map(function ($topic) {
            $topic->classworks_count = Classwork::where('topic_id', $topic->id)->count();
            return $topic;
        });

        return response()->json($topics);
    }

    public function updateClassworkTopic(Request $request, $id)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'published' => 'nullable|boolean',
        ]);

        DB::beginTransaction();
        try {
            $topic = Topics::findOrFail($id);

            $duplicate = Topics::where('class_id', $topic->class_id)
                ->where('name', $validated['name'])
                ->where('id', '!=', $topic->id)
                ->exists();

            if ($duplicate) {
                return response()->json([
                    'success' => false,
                    'message' => 'Another topic with this name already exists',
                ], 422);
            }

            $topic->update([
                'name' => $validated['name'],
                'description' => $validated['description'] ?? $topic->description,
                'published' => $request->has('published') ? (bool) $validated['published'] : $topic->published,
            ]);

            DB::commit();
            return response()->json([
                'success' => true,
                'message' => $topic,
            ], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    public function deleteClassworkTopic(Request $request, $id)
    {
        DB::beginTransaction();
        try {
            $topic = Topics::findOrFail($id);

            // Detach topic from any classworks rather than cascading deletes.
            Classwork::where('topic_id', $topic->id)->update(['topic_id' => null]);
            $topic->delete();

            DB::commit();
            return response()->json([
                'success' => true,
                'message' => 'Topic deleted',
            ], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    public function reorderClassworkTopics(Request $request)
    {
        $validated = $request->validate([
            'order' => 'required|array',
            'order.*' => 'integer',
        ]);

        DB::beginTransaction();
        try {
            foreach ($validated['order'] as $index => $topicId) {
                Topics::where('id', $topicId)->update(['order' => $index]);
            }
            DB::commit();
            return response()->json(['success' => true], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    public function storeClassworkTopic(Request $request)
    {
        DB::beginTransaction();

        $validated = $request->validate([
            'topic' => 'required|string|max:255',
            'class_id' => 'required',
        ]);

        try {
            $class_id = getClassId($request->class_id);

            // Check if topic already exists for this class
            $topicExists = Topics::where('class_id', $class_id)
                ->where('name', $request->topic)
                ->exists();


            if (!$topicExists) {
                // Create the topic
                $topic = Topics::create([
                    'name' => $request->topic,
                    'class_id' => $class_id,
                ]);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => "Topic already exists"
                ], 422);
            }

            DB::commit();
            return response()->json([
                'success' => true,
                'message' =>  $topic
            ], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function classWorks2222($id)
    {
        $class_id = getClassId($id);
        $classroom = Classroom::with(['classworks' => function ($query) {
            $query->orderBy('created_at', 'desc');
        }, 'classworks.links', 'classworks.attachment'])->findOrFail($class_id);

        return response()->json($classroom->classworks);
    }

    public function classWorks($id)
    {
        $class_id = getClassId($id);
        $user = auth('api')->user();

        $student_id = Students::where('user_id', $user->id)->first()?->id;
        $classroom = Classroom::with([
            'classworks' => function ($query) use ($user, $student_id) {
                $query->orderBy('created_at', 'desc');

                if ($user->role === 'student') {
                    $query->with(['scores' => function ($q) use ($student_id) {
                        $q->where('student_id', $student_id);
                    }]);
                } else {
                    $query->with(['scores.student']);
                }
            },
            'classworks.links',
            'classworks.topic',
            'classworks.attachment'
        ])->findOrFail($class_id);

        if ($user->role === 'student') {
            $classworks = $classroom->classworks
                ->filter(function ($classwork) {
                    return $classwork->published == 1;
                })
                ->map(function ($classwork) {
                    $classwork->score = $classwork->scores->first() ? $classwork->scores->first()->score : null;
                    unset($classwork->scores);
                    return $classwork;
                });
        } else {
            $classworks = $classroom->classworks->map(function ($classwork) {
                $classwork->submissions = $classwork->scores;
                unset($classwork->scores);
                return $classwork;
            });
        }

        return response()->json($classworks);
    }

    public function classWorksSubmission($id)
    {
        $class = getClassWorkId($id);
        $students = ClassroomStudent::with('student.user')
            ->where('class_id', $class->class_id)
            ->orderBy(
                Students::select('lname')
                    ->whereColumn('students.id', 'classroom_students.student_id')
                    ->limit(1),
                'asc'
            )
            ->get();
        foreach ($students as $student) {
            $student->score =  ClassworkScores::where('classwork_id', $class->id)->with([])->where('student_id', $student->student_id)->first();
            $student->attachments =  StudentSubmission::where('classwork_id', $class->id)->with([])->where('student_id', $student->student_id)->get();
            $student->messageCount =  ClassworkPrivateMessage::where('classwork_id', $class->id)->with([])->where('student_id', $student->student_id)->count();
        }
        return response()->json($students);
    }

    public function storeClassworkTopicScore(Request $request)
    {
        DB::beginTransaction();

        $request->validate([
            'student_id' => 'required|integer',
            'classwork_id' => 'required',
            'scores' => 'required',
        ]);

        $classwork = getClassWorkId($request->classwork_id);

        try {
            $previous = ClassworkScores::where('student_id', $request->student_id)
                ->where('classwork_id', $classwork->id)
                ->value('score');

            // Use updateOrCreate to either update existing record or create new one
            $score = ClassworkScores::updateOrCreate(
                [
                    'student_id' => $request->student_id,
                    'classwork_id' => $classwork->id,
                ],
                [
                    'score' => $request->scores,
                    'status' => "graded",
                ]
            );


            DB::commit();
            return response()->json([
                'success' => true,
                'message' => $score,
                'action' => $score->wasRecentlyCreated ? 'created' : 'updated'
            ], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function storeClassworkTopicScoreBulk(Request $request)
    {
        DB::beginTransaction();

        $request->validate([
            // 'scores' => 'required|array',
            // 'scores.*.student_id' => 'required|integer',
            // 'scores.*.scores' => 'required|string', // Changed from 'score' to 'scores'
            // 'classwork_id' => 'required',
        ]);

        $classwork = getClassWorkId($request->classwork_id);

        try {
            $results = [];
            $createdCount = 0;
            $updatedCount = 0;

            foreach ($request->scores as $scoreData) {
                $score = ClassworkScores::updateOrCreate(
                    [
                        'student_id' => $scoreData['student_id'],
                        'classwork_id' => $classwork->id,
                    ],
                    [
                        'score' => $scoreData['scores'], // Match the field name
                        'status' => $scoreData['status'] ?? 'graded', // Add status from request
                    ]
                );

                $results[] = $score;
                if ($score->wasRecentlyCreated) {
                    $createdCount++;
                } else {
                    $updatedCount++;
                }
            }


            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Bulk scores update successful',
                'data' => [
                    'total_processed' => count($results),
                    'created' => $createdCount,
                    'updated' => $updatedCount,
                ]
            ], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => 'Bulk update failed: ' . $e->getMessage()
            ], 500);
        }
    }



    /**
     * Build the DepEd class-record rows for every learner in a classroom.
     *
     * One row per learner carrying all three quarters: the Written Works /
     * Performance Tasks / Quarterly Assessment totals, each component's
     * Percentage Score and Weighted Score, the Initial Grade, and the
     * transmuted Quarterly Grade. Attendance is deliberately absent — DepEd
     * does not fold it into the grade.
     *
     * @param  \Illuminate\Support\Collection  $studentList  ClassroomStudent rows
     * @param  array<string, array<string, \Illuminate\Support\Collection>>  $classworkByQuarter
     *         quarter => type => published classwork with scores eager-loaded
     */
    public function generateStudentData($studentList, array $classworkByQuarter, Classroom $classroom): array
    {
        $weights = $classroom->weights();
        $students = [];

        foreach ($studentList as $i => $enrolment) {
            $studentId = (int) $enrolment->student_id;

            $quarters = [];
            $quarterlyGrades = [];

            foreach (Classwork::getQuarters() as $quarter) {
                $components = [];

                foreach (Classwork::TYPE_WEIGHT_KEY as $type => $weightKey) {
                    $items = $classworkByQuarter[$quarter][$type] ?? collect();

                    $earned   = 0.0;
                    $total    = 0.0;
                    $recorded = 0;
                    foreach ($items as $item) {
                        $total += (float) ($item->points_possible ?? 0);
                        $score = collect($item->scores)->firstWhere('student_id', $studentId);

                        if ($score && $score->score !== null) {
                            $recorded++;
                            $earned += (float) $score->score;
                        }
                    }

                    $components[$weightKey] = [
                        'earned'   => $earned,
                        'total'    => $total,
                        'recorded' => $recorded,
                        // Item ids let the front end line up score columns.
                        'ids'      => collect($items)->pluck('id')->toArray(),
                    ];
                }

                $result = GradeHelper::quarterlyGrade($components, $weights);
                $result['ids'] = [
                    'ww' => $components['ww']['ids'],
                    'pt' => $components['pt']['ids'],
                    'qa' => $components['qa']['ids'],
                ];

                $quarters[$quarter] = $result;
                $quarterlyGrades[] = $result['quarterlyGrade'];
            }

            $finalGrade = GradeHelper::finalGrade($quarterlyGrades);

            $students[] = [
                'key'         => (string) $i,
                'number'      => ($i + 1) . '.',
                'sid'         => $enrolment->student->id ?? null,
                'lrn'         => $enrolment->student->lrn ?? null,
                'studentName' => ($enrolment->student->lname ?? '') . ', ' . ($enrolment->student->fname ?? ''),
                'student'     => $enrolment->student,

                'quarters' => $quarters,

                // Flattened for the grid: null means "not graded yet".
                'q1GradeScore' => $quarters['first']['quarterlyGrade'],
                'q2GradeScore' => $quarters['second']['quarterlyGrade'],
                'q3GradeScore' => $quarters['third']['quarterlyGrade'],
                'q1Grade'      => $quarters['first']['quarterlyGrade'] ?? '-',
                'q2Grade'      => $quarters['second']['quarterlyGrade'] ?? '-',
                'q3Grade'      => $quarters['third']['quarterlyGrade'] ?? '-',

                'finalGradeScore' => $finalGrade,
                'finalGrade'      => $finalGrade ?? '-',
                'descriptor'      => GradeHelper::descriptor($finalGrade),
                'remarks'         => GradeHelper::remarks($finalGrade),

                'color'          => $enrolment->color,
                'q1Comment'      => $enrolment->q1_comment,
                'q2Comment'      => $enrolment->q2_comment,
                'q3Comment'      => $enrolment->q3_comment,
                'overallComment' => $enrolment->overall_comment,
            ];
        }

        return $students;
    }

    /**
     * The class record for a classroom: the classwork columns per quarter plus
     * every learner's computed quarterly and final grades.
     *
     * Learners see only their own scores; the grades themselves are always
     * computed from the full set so the numbers match what the teacher sees.
     */
    public function classWorkGradesheet($id)
    {
        $class_id = getClassId($id);
        $classroom = Classroom::with(['subject', 'faculty', 'sy', 'section.gradeLevel'])->findOrFail($class_id);
        $user = auth('api')->user();

        $studentIdFilter = null;

        if ($user->role === 'student') {
            $student = Students::where('user_id', $user->id)->first();

            if (!$student) {
                return response()->json([
                    'success' => false,
                    'message' => 'Learner record not found.',
                ], 404);
            }

            $studentIdFilter = $student->id;
        }

        // quarter => type => published classwork, scores eager-loaded.
        $classworkByQuarter = [];
        $counts = [];

        foreach (Classwork::getQuarters() as $quarter) {
            $counts[$quarter] = 0;

            foreach (Classwork::getTypes() as $type) {
                $items = Classwork::where('class_id', $class_id)
                    ->where('type', $type)
                    ->where('quarter', $quarter)
                    ->where('published', 1)
                    ->orderBy('created_at')
                    ->with('scores')
                    ->get();

                $classworkByQuarter[$quarter][$type] = $items;
                $counts[$quarter] += $items->count();
            }
        }

        $students = ClassroomStudent::with(['student.user', 'student.gradeLevel', 'student.section'])
            ->where('class_id', $class_id)
            ->when($studentIdFilter, fn($q) => $q->where('student_id', $studentIdFilter))
            ->orderBy(
                Students::select('lname')
                    ->whereColumn('students.id', 'classroom_students.student_id')
                    ->limit(1),
                'asc'
            )
            ->get();

        $student_with_grades = $this->generateStudentData($students, $classworkByQuarter, $classroom);

        // Learners must not see their classmates' scores, so trim the payload
        // after the grades have already been computed from the full set.
        if ($studentIdFilter) {
            foreach ($classworkByQuarter as $quarter => $byType) {
                foreach ($byType as $type => $items) {
                    $classworkByQuarter[$quarter][$type] = $items->map(function ($item) use ($studentIdFilter) {
                        $item->scores = collect($item->scores)
                            ->where('student_id', $studentIdFilter)
                            ->values();

                        return $item;
                    });
                }
            }
        }

       $academicRecords = AcademicRecords::where('class_id', $class_id)
        ->get()
        ->keyBy('quarter');

    return response()->json([
        'success'             => true,
        'classroom'           => $classroom,
        'weights'             => $classroom->weights(),
        'types'               => Classwork::TYPES,
        'quarter_labels'      => Classwork::QUARTERS,
        'classwork'           => $classworkByQuarter,
        'counts'              => $counts,
        'students'            => $students,
        'student_with_grades' => $student_with_grades,
        'academic_records'    => $academicRecords,  // g dungag nko
    ], 200);
}

    public function classroomSettings($id)
    {
        $class_id = getClassId($id);
        $classroom = Classroom::with(['subject', 'faculty', 'sy'])->findOrFail($class_id);
        return response()->json($classroom);
    }

    public function subjects()
    {
        $user = auth('api')->user();

        if ($user->role === 'faculty') {
            $faculty = Faculties::where('user_id', $user->id)->first();
            $settings = Settings::orderBy('id', 'DESC')->first();

            if (!$faculty || !$settings) {
                return response()->json([]);
            }

            $subjectIds = Classroom::where('faculty_id', '!=', 0) //$faculty->id
                // ->where('sy_id', $settings->sy_id)
                // ->where('quarter', $settings->quarter)
                ->pluck('subject_id')
                ->unique();

            $subjects = Subjects::whereIn('id', $subjectIds)
                ->orderBy('subject_name', 'asc')
                ->get();

            return response()->json($subjects);
        }

        $subjects = Subjects::orderBy('subject_name', 'asc')->get();
        return response()->json($subjects);
    }

    public function facultySubjects()
    {
        $settings = Settings::orderBy('id', 'DESC')->first();
        if (!$settings) {
            return response()->json([
                'success' => false,
                'message' => 'No setting available'
            ], 404);
        }

        $user = auth('api')->user();
        $faculty = Faculties::where('user_id', $user->id)->firstOrFail();

        $subjects = Classroom::with('subject')
            ->where('faculty_id', $faculty->id)
            ->where(function ($query) use ($settings) {
                $query->where('sy_id', '=', $settings->sy_id)
                    ->orWhere('quarter', '=', $settings->quarter);
            })
            ->get()
            ->map(function ($classroom) {
                return [
                    'id' => $classroom->subject->id,
                    'subject_name' => $classroom->subject->subject_name,
                    'subject_code' => $classroom->subject->subject_code,
                ];
            })
            ->unique('id') // remove duplicates based on subject id
            ->values();    // reindex array

        return response()->json($subjects);
    }


    /**
     * Faculty subjects overview for the current SY + quarter — each subject
     * with its sections, student count, and a ranked student list (by average
     * percentage across graded classwork). Powers the Subjects menu + preview.
     */
    public function facultySubjectsOverview()
    {
        $settings = Settings::orderBy('id', 'DESC')->first();
        $user = auth('api')->user();
        $faculty = Faculties::where('user_id', $user->id)->firstOrFail();

        $classrooms = Classroom::with('subject')
            ->where('faculty_id', $faculty->id)
            ->where('sy_id', $settings?->sy_id)
            ->get();

        // Group classrooms by subject.
        $bySubject = [];
        foreach ($classrooms as $c) {
            $sid = $c->subject->id ?? 0;
            if (!isset($bySubject[$sid])) {
                $bySubject[$sid] = [
                    'id'           => $sid,
                    'subject_name' => $c->subject->subject_name ?? 'Subject',
                    'subject_code' => $c->subject->subject_code ?? '',
                    'sections'     => [],
                    'class_ids'    => [],
                ];
            }
            if ($c->section) $bySubject[$sid]['sections'][] = $c->section->name;
            $bySubject[$sid]['class_ids'][] = $c->id;
        }

        $result = [];
        foreach ($bySubject as $sub) {
            $classIds = $sub['class_ids'];

            $students = ClassroomStudent::join('students', 'students.id', '=', 'classroom_students.student_id')
                ->join('users', 'users.id', '=', 'students.user_id')
                ->join('classroom', 'classroom.id', '=', 'classroom_students.class_id')
                ->leftJoin('sections', 'classroom.section_id', '=', 'sections.id')
                ->whereIn('classroom_students.class_id', $classIds)
                ->select(
                    'students.id as student_id',
                    'students.fname',
                    'students.lname',
                    'users.image',
                    'sections.name as section'
                )
                ->get()
                ->unique('student_id')
                ->values();

            $ranked = $students->map(function ($s) use ($classIds) {
                $rows = DB::table('classwork_scores')
                    ->join('classwork', 'classwork.id', '=', 'classwork_scores.classwork_id')
                    ->whereIn('classwork.class_id', $classIds)
                    ->where('classwork_scores.student_id', $s->student_id)
                    ->whereNotNull('classwork_scores.score')
                    ->select('classwork_scores.score', 'classwork.points_possible')
                    ->get();

                $pcts = $rows
                    ->filter(fn($r) => $r->points_possible > 0)
                    ->map(fn($r) => ($r->score / $r->points_possible) * 100);

                return [
                    'student_id'   => $s->student_id,
                    'name'         => trim(
                        ($s->lname ? $s->lname . ', ' : '') . ($s->fname ?? '')
                    ) ?: 'Student',
                    'image'        => $s->image,
                    'section'      => $s->section,
                    'average'      => $pcts->count() ? round($pcts->avg()) : null,
                    'graded_count' => $rows->count(),
                ];
            })
                ->sortByDesc(fn($x) => $x['average'] === null ? -1 : $x['average'])
                ->values();

            $result[] = [
                'id'            => $sub['id'],
                'subject_name'  => $sub['subject_name'],
                'subject_code'  => $sub['subject_code'],
                'sections'      => array_values(array_unique($sub['sections'])),
                'student_count' => $ranked->count(),
                'students'      => $ranked,
            ];
        }

        return response()->json(array_values($result));
    }

    public function studentTurnIn(Request $request)
{
    DB::beginTransaction();

    $request->validate([
        'classwork_id' => 'required',
        'image'        => 'nullable|image|mimes:jpeg,jpg,png,gif,webp|max:10240',
    ]);

    try {
        $user = auth('api')->user();
        $student = Students::where('user_id', $user->id)->firstOrFail();
        $classwork = getClassWorkId($request->classwork_id);

        $scoreValue = 0;
        $maxPoints  = 0;
        $status     = 'turned-in';

        // ✅ Kung quiz-linked ang classwork ug naay gi-upload nga answer sheet photo
        if ($classwork->quiz_id && $request->hasFile('image')) {
            $auto = $this->autoScoreAnswerSheet($classwork, $student, $request->file('image'));

            if (isset($auto['error'])) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => $auto['error'],
                ], 422);
            }

            $scoreValue = $auto['score'];
            $maxPoints  = $auto['max'];
            $status     = 'graded'; // auto-checked na
        }

        // ✅ Check existing
        $existing = ClassworkScores::where('student_id', $student->id)
            ->where('classwork_id', $classwork->id)
            ->first();

        // ✅ Kung naay bag-ong auto-score gikan sa image, gamita kini.
        // Kung wala (walay image), i-keep ang existing o 0.
        $finalScore = $request->hasFile('image')
            ? $scoreValue
            : ($existing?->score ?? 0);

        $score = ClassworkScores::updateOrCreate(
            [
                'student_id'  => $student->id,
                'classwork_id' => $classwork->id,
            ],
            [
                'score'  => $finalScore,
                'status' => $status,
            ]
        );

        logActivity([
            'class_id'    => $classwork->class_id,
            'student_id'  => $student->id,
            'type'        => 'submit',
            'title'       => 'Classwork Turned In',
            'description' => trim(($student->fname ?? '') . ' ' . ($student->lname ?? ''))
                . ' turned in "' . ($classwork->title ?? 'classwork') . '"',
            'meta'        => ['classwork_id' => $classwork->id, 'score' => $score->score],
            'visible_to'  => ['faculty'],
        ]);

        DB::commit();
        return response()->json([
            'success' => true,
            'message' => $request->hasFile('image')
                ? "Turned in! Auto-scored: {$score->score}/{$maxPoints}"
                : 'Turned in successfully',
            'score'   => $score->score,
            'max'     => $maxPoints,
            'action'  => $score->wasRecentlyCreated ? 'created' : 'updated',
        ], 200);
    } catch (\Exception $e) {
        DB::rollBack();
        return response()->json([
            'success' => false,
            'message' => $e->getMessage(),
        ], 500);
    }
}


/**
 * Auto-score a student's shaded answer sheet using OCR (Roll No, LRN, Paper Code)
 * + OMR (bubble detection).
 */
private function autoScoreAnswerSheet($classwork, $student, $imageFile): array
{
    $imagePath = $imageFile->getRealPath();

    // 1️⃣ OCR gikan sa papel
           // 1️⃣ OCR gikan sa papel
    $ocrText = $this->runTesseractOcr($imagePath);

    // Normalize: O/o -> 0, l/I/| -> 1 (mas sakto sa digits)
    $normalized = preg_replace('/[Oo]/', '0', $ocrText);
    $normalized = preg_replace('/[lI|]/', '1', $normalized);

    // 2️⃣ Extract Roll No (flexible: "Roll No: 0023", "Ro11 No 0023", "Rol1 No: 0023")
    $ocrRoll = null;
    if (preg_match('/R[o0][a-z0-9]{0,4}[\s\.:;\-]*N[o0][\s:\.\-]*([0-9]{1,6})/i', $normalized, $m)) {
        $raw = preg_replace('/\D/', '', $m[1]);
        if (strlen($raw) >= 1) {
            $ocrRoll = str_pad($raw, 4, '0', STR_PAD_LEFT);
        }
    }

    // 3️⃣ Extract LRN (12 digits — pinaka-saligan nga identity)
    $ocrLrn = null;
    if (preg_match('/L\s*R\s*N[\s:\.\-]*([0-9]{12})/i', $normalized, $m)) {
        $ocrLrn = trim($m[1]);
    } elseif (preg_match('/\b(1[0-9]{11})\b/', $normalized, $m)) {
        $ocrLrn = trim($m[1]);
    }

    // 4️⃣ Extract Paper Code (AS-54)
    $ocrPaper = null;
    if (preg_match('/\b(AS\s*[-–]\s*[0-9]+)\b/i', $ocrText, $m)) {
        $ocrPaper = strtoupper(preg_replace('/[\s–]+/', '-', trim($m[1])));
    }

    // ✅ Debug log
    \Illuminate\Support\Facades\Log::info('[StudentTurnIn OCR]', [
        'student_roll' => $student->roll_number,
        'student_lrn'  => $student->lrn,
        'ocr_roll'     => $ocrRoll,
        'ocr_lrn'      => $ocrLrn,
        'ocr_paper'    => $ocrPaper,
        'ocr_text'     => $ocrText,
    ]);

    // 5️⃣ Validate Identity — LRN ang unahon (kay 12-digit mas klaro kaysa 4-digit Roll No)
    if ($ocrLrn) {
        $paperStudent = \App\Models\Students::where('lrn', $ocrLrn)->first();
        if (!$paperStudent) {
            return ['error' => "Invalid LRN ({$ocrLrn}) on the paper."];
        }
        if ((int) $paperStudent->id !== (int) $student->id) {
            return ['error' => "Wrong paper! This paper belongs to Roll No {$paperStudent->roll_number}, not yours ({$student->roll_number})."];
        }
        // Sakto ang LRN — salig na, kuhaa ang iyang roll number
        $ocrRoll = $student->roll_number;
    } elseif ($ocrRoll) {
        if ((int) $ocrRoll !== (int) $student->roll_number) {
            return ['error' => "Wrong paper! This paper belongs to Roll No {$ocrRoll}, not yours ({$student->roll_number})."];
        }
    } else {
        return ['error' => 'Could not read Roll No or LRN from the paper. Make sure the header is clear.'];
    }

    // 6️⃣ Validate Paper Code
    $expectedPaper = 'AS-' . $classwork->id;
    if ($ocrPaper && $ocrPaper !== strtoupper($expectedPaper)) {
        return ['error' => "Wrong paper! This sheet is {$ocrPaper}, but you are turning in for {$expectedPaper}."];
    }

    // 5️⃣ Kuhaa ang question set/grid (parehas sa Faculty Portal)
    $answerSheet = new \App\Http\Controllers\AnswerSheetController();
    $set = (function () use ($answerSheet, $classwork) {
        $ref = new \ReflectionMethod($answerSheet, 'questionSet');
        $ref->setAccessible(true);
        return $ref->invoke($answerSheet, $classwork->slug ?? $classwork->id);
    })();

    if (isset($set['error'])) {
        return ['error' => $set['error']];
    }

    $grid = \App\Support\AnswerSheetLayout::grid($set['bubble']);

    // 6️⃣ OMR read
    try {
        $reader = \App\Support\OmrReader::fromFile($imagePath);

        try {
            $points = [];
            foreach ($grid as $row) {
                foreach ($row['bubbles'] as $bubble) {
                    $points[] = \App\Support\AnswerSheetLayout::normalized($bubble['x'], $bubble['y']);
                }
            }
            $result = $reader->analyze($points, \App\Support\AnswerSheetLayout::bubbleRadiusFraction());

            $optionRows = [];
            $cursor = 0;
            foreach ($grid as $row) {
                $options = [];
                foreach ($row['bubbles'] as $bubble) {
                    $options[] = [
                        'value' => $bubble['value'],
                        'fill'  => round($result['fills'][$cursor++], 3),
                    ];
                }
                $optionRows[] = $options;
            }
        } catch (\RuntimeException $markerError) {
            $slots = array_map(function ($q) {
                if ($q['type'] === 'true-false') return ['true', 'false'];
                return array_map(fn($i) => chr(97 + $i), array_keys(array_values($q['options'])));
            }, $set['bubble']);

            $fillRows = $reader->scanSequence(array_map('count', $slots));

            $optionRows = [];
            foreach ($slots as $i => $values) {
                $options = [];
                foreach ($values as $j => $value) {
                    $options[] = ['value' => $value, 'fill' => round($fillRows[$i][$j], 3)];
                }
                $optionRows[] = $options;
            }
        }
    } catch (\Throwable $e) {
        return ['error' => 'Could not read your answer sheet. Make sure the photo is clear and all four corner squares are visible.'];
    }

    // 7️⃣ Compute score
    $totalAwarded = 0;
    $maxPoints = 0;
    $FILLED = 0.40;

    foreach ($grid as $i => $row) {
        $maxPoints += (int) $row['points'];

        $options = $optionRows[$i];
        usort($options, fn($a, $b) => $b['fill'] <=> $a['fill']);
        $top = $options[0] ?? ['fill' => 0, 'value' => null];
        $second = $options[1] ?? ['fill' => 0];

        if ($top['fill'] >= $FILLED && $second['fill'] < $FILLED) {
            if ($top['value'] === $row['correct']) {
                $totalAwarded += (int) $row['points'];
            }
        }
    }

    return ['score' => $totalAwarded, 'max' => $maxPoints];
}

/**
 * Run Tesseract OCR on the image to read the header (Roll No, LRN, Paper Code).
 */
private function runTesseractOcr(string $imagePath): string
{
    $binary   = config('services.tesseract.path') ?: 'C:/Program Files/Tesseract-OCR/tesseract.exe';
    $tessdata = config('services.tesseract.tessdata') ?: 'C:/Program Files/Tesseract-OCR/tessdata';

    $ocrPath = $imagePath;
    $tmpFile = null;

    // ✅ Crop top 40% sa image ug i-upscale 2x para klaro ang header sa Tesseract
        if (extension_loaded('gd')) {
        $info = @getimagesize($imagePath);
        if ($info) {
            [$width, $height] = $info;

            // ✅ Crop header band lang (7.5% to 19.5% sa height) — naa dinhi ang Name/Roll/LRN/Paper
            // ✅ Full width (cropX = 0) para dili maputol ang "Roll No:" sa wala (left: 14mm = 6.67%)
            $cropX      = 0;
            $cropY      = (int) round($height * 0.075);
            $cropWidth  = $width;
            $cropHeight = (int) round($height * 0.12);

            $src = @imagecreatefromstring(file_get_contents($imagePath));
            if ($src) {
                $dst = imagecreatetruecolor($cropWidth, $cropHeight);
                $white = imagecolorallocate($dst, 255, 255, 255);
                imagefill($dst, 0, 0, $white);
                imagecopy($dst, $src, 0, 0, $cropX, $cropY, $cropWidth, $cropHeight);

                $scaled = imagescale($dst, $cropWidth * 2, $cropHeight * 2, IMG_BICUBIC);
                $tmpFile = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'ocr_header_' . uniqid() . '.png';
                imagepng($scaled ?: $dst, $tmpFile);

                imagedestroy($src);
                imagedestroy($dst);
                if ($scaled) imagedestroy($scaled);

                if (file_exists($tmpFile)) {
                    $ocrPath = $tmpFile;
                }
            }
        }
    }

    $process = new \Symfony\Component\Process\Process([
        $binary,
        $ocrPath,
        'stdout',
        '--psm', '6',
        '--tessdata-dir', $tessdata,
        '-l', 'eng',
    ]);
    $process->setTimeout(20);
    $process->run();

    if ($tmpFile && file_exists($tmpFile)) {
        @unlink($tmpFile);
    }

    if (!$process->isSuccessful()) {
        \Illuminate\Support\Facades\Log::warning('[StudentTurnIn OCR] failed', [
            'error' => $process->getErrorOutput(),
        ]);
        return '';
    }

    return $process->getOutput();
}
    public function storeStudentWorkLink(Request $request)
    {

        DB::beginTransaction();
        $request->validate([
            'classwork_id' => 'required',
            'type' => 'required',
            'link' => 'required|url',
        ]);
        $classwork = getClassWorkId($request->classwork_id);
        $classwork_data = Classwork::find($classwork->id);
        if ($classwork) {
            // Check if classwork has a due date
            if ($classwork_data->due_date) {
                $now = now();
                $dueDate = Carbon::parse($classwork_data->due_date);

                // Case 1: Check if submission is after due date and close_after_due_date is enabled
                if ($classwork_data->close_after_due_date && $now->gt($dueDate)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Submission deadline has passed. This assignment is closed.'
                    ], 403);
                }

                // Case 2: Check if submission is after due date (but late submissions allowed)
                if (!$classwork_data->close_after_due_date && $now->gt($dueDate)) {
                    // Late submission - you might want to log this or return a warning
                    return response()->json([
                        'success' => true,
                        'warning' => 'This is a late submission.',
                        'message' => 'Assignment submitted successfully (late)'
                    ]);
                }
            }
        }

        try {
            $user = auth('api')->user();
            $student = Students::where('user_id', $user->id)->first();
            $score = StudentSubmission::create(
                [
                    'student_id' => $student->id,
                    'classwork_id' => $classwork->id,
                    'file_link' => $request->link,
                    'type' => 'link',
                    'ext' => 'link',
                ]
            );

            DB::commit();
            return response()->json([
                'success' => true,
                'message' => $score,
                'action' => $score->wasRecentlyCreated ? 'created' : 'updated'
            ], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function getStudentDetails()
    {
        $user = auth('api')->user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }
        $student = Students::where('user_id', $user->id)->first();
        if (!$student) {
            return response()->json(['error' => 'Student not found'], 404);
        }

        return $student;
    }

  public function classworkSubmission($class_id)
{
    $student_id = $this->getStudentDetails()->id;
    $classwork = getClassWorkId($class_id);

    $classQuiz = ClassQuiz::with(['questions.quizQuestion.question'])
        ->where('classwork_id', $classwork->id)
        ->where('student_id', $student_id)
        ->where("status", "done")
        ->first();

    $submission = StudentSubmission::where('student_id', $student_id)
        ->where('classwork_id', $classwork->id)
        ->get();

    $score = ClassworkScores::where('classwork_id', $classwork->id)
        ->where('student_id', $student_id)
        ->first();

    $returnComment = null;
    if ($score && $score->status === 'returned') {
        $returnComment = ClassworkPrivateMessage::where('classwork_id', $classwork->id)
            ->where('student_id', $student_id)
            ->orderBy('created_at', 'desc')
            ->first()?->message;
    }

    if (isset($classwork->quiz_id) && $classwork->quiz_id > 0) {
        $submission->push([
            'quiz_id' => $classwork->quiz_id,
            'type'    => 'quiz',
            'data'    => $classQuiz,
        ]);
    }

    // ✅ Teacher's attachments (files uploaded sa FormClasswork)
    $teacherAttachments = Attachment::where('classwork_id', $classwork->id)->get();

    return response()->json([
        'submissions'      => $submission,
        'score'            => $score ? ['score' => $score->score, 'status' => $score->status] : null,
        'return_comment'   => $returnComment,
        'attachments'      => $teacherAttachments,                    // ✅ BAGO
        'has_answer_sheet' => (bool) ($classwork->quiz_id > 0),       // ✅ BAGO
        'classwork_slug'   => $classwork->slug,                       // ✅ BONUS (for URL)
    ]);
}

    public function returnClassworkSubmission(Request $request)
    {
        $request->validate([
            'student_id'  => 'required|integer',
            'classwork_id' => 'required',
        ]);

        try {
            $classwork = getClassWorkId($request->classwork_id);
            $classwork->load(['classroom']);
            $user = auth('api')->user();
            $faculty = Faculties::where('user_id', $user->id)->firstOrFail();
            $student = Students::find($request->student_id);

            ClassworkScores::updateOrCreate(
                ['student_id' => $request->student_id, 'classwork_id' => $classwork->id],
                ['status' => 'returned', 'score' => null]
            );

            if ($request->filled('comment')) {
                ClassworkPrivateMessage::create([
                    'classwork_id' => $classwork->id,
                    'message'      => $request->comment,
                    'faculty_id'   => $faculty->id,
                    'student_id'   => $request->student_id,
                    'sender_id'    => $faculty->id,
                    'sender_type'  => 'faculty',
                ]);
            }

            if ($student) {
                $fullname = $faculty->fname . ' ' . $faculty->lname;
            }


            return response()->json(['success' => true, 'message' => 'Work returned successfully'], 200);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function updateStudentRowColor(Request $request)
    {
        try {
            $class_id = getClassId($request->class_id);
            $cs = ClassroomStudent::where('class_id', $class_id)
                ->where('student_id', $request->student_id)
                ->firstOrFail();

            $cs->color = $request->color ?: null;
            $cs->save();

            return response()->json(['success' => true]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function storeStudentSubmission(Request $request)
    {
        $settings = Settings::with(['sy'])->orderBy('id', 'DESC')->first();

        $request->validate([
            'classwork_id' => 'required',
            'file' => 'required|file|max:10240|mimes:pdf,doc,docx,jpg,jpeg,png'
        ]);

        if (!$request->hasFile('file')) {
            return response()->json([
                'success' => false,
                'message' => 'No file was uploaded.'
            ], 422);
        }

        $file = $request->file('file');

        if (!$file->isValid()) {
            return response()->json([
                'success' => false,
                'message' => $file->getErrorMessage()
            ], 422);
        }

        $classwork = getClassWorkId($request->classwork_id);

        if (!$classwork) {
            return response()->json([
                'success' => false,
                'message' => 'Classwork not found.'
            ], 404);
        }

        $classwork_data = Classwork::find($classwork->id);

        if (!$classwork_data) {
            return response()->json([
                'success' => false,
                'message' => 'Classwork data not found.'
            ], 404);
        }

        $isLate = false;

        if ($classwork_data->due_date) {
            $now = now();
            $dueDate = Carbon::parse($classwork_data->due_date);

            if ($classwork_data->close_after_due_date && $now->gt($dueDate)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Submission deadline has passed. This assignment is closed.'
                ], 403);
            }

            if (!$classwork_data->close_after_due_date && $now->gt($dueDate)) {
                $isLate = true;
            }
        }

        try {
            DB::beginTransaction();

            $user = auth('api')->user();

            if (!$user) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthorized user.'
                ], 401);
            }

            $student = Students::where('user_id', $user->id)->first();

            if (!$student) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Student record not found.'
                ], 404);
            }

            $extension = $file->getClientOriginalExtension();
            $fileName = 'submission-' . time() . '-' . Str::random(10) . '.' . $extension;

            $main_folder = $settings->sy->year . '-' . $settings->sy->year2;
            $uploadPath = public_path("uploads/classwork/{$main_folder}/submission");

            if (!File::isDirectory($uploadPath)) {
                File::makeDirectory($uploadPath, 0755, true, true);
            }

            $file->move($uploadPath, $fileName);

            $score = StudentSubmission::create([
                'student_id'   => $student->id,
                'classwork_id' => $classwork->id,
                'file_link'    => "{$main_folder}/submission/{$fileName}",
                'type'         => 'file',
                'ext'          => $extension,
            ]);

            logActivity([
                'class_id'    => $classwork->class_id,
                'student_id'  => $student->id,
                'type'        => 'submit',
                'title'       => 'File Uploaded',
                'description' => trim(($student->fname ?? '') . ' ' . ($student->lname ?? ''))
                    . ' uploaded a file for "' . ($classwork->title ?? 'classwork') . '"'
                    . ($isLate ? ' (late)' : ''),
                'meta'        => [
                    'classwork_id' => $classwork->id,
                    'file'         => "{$main_folder}/submission/{$fileName}",
                    'late'         => (bool) $isLate,
                ],
                'visible_to'  => ['faculty'],
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Assignment submitted successfully.',
                'data' => $score,
                'action' => $score->wasRecentlyCreated ? 'created' : 'updated',
                'warning' => $isLate ? 'This is a late submission.' : null
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }


    public function deleteClasswork333(Request $request)
    {
        $classworks = Classwork::find($request->id);
        $attachments = Attachment::where('classwork_id', $request->id)->get();
        DB::beginTransaction();
        try {
            foreach ($attachments ?? [] as $attachment) {
                $filePath = public_path('uploads/submission/' . $attachment->file_link);

                if (File::exists($filePath)) {
                    var_dump("exist");
                    //File::delete($filePath);
                }
                $attachment->delete();
            }
            $classworks->delete();
            DB::commit();
            return response()->json(['success' => true, 'message' => 'deleted'], 200);
        } catch (\Exception $e) {
            DB::rollBack();
        }
    }

    public function deleteStudentSubmission(Request $request)
    {
        $submission = StudentSubmission::find($request->id);
        if ($submission->type === 'file') {
            $filePath = public_path('uploads/classwork/' . $submission->file_link);
            if (File::exists($filePath)) {
                File::delete($filePath);
            }
        }
        $submission->delete();
        return "deleted";
    }

    public function updateClassroomSettings(Request $request)
    {

        $class_id = getClassId($request->id);
        $settings = Settings::with(['sy'])->orderBy('id', 'DESC')->first();
        if (!isset($settings)) {
            return response()->json([
                'success' => false,
                'message' => 'No setting available'
            ], 404); // HTTP 404 Not Found
        }
        $user = auth('api')->user();
        $faculty = Faculties::where('user_id', $user->id)->firstOrFail();

        $classroom = Classroom::findOrFail($class_id);

        // The Settings tab is grading-only: quarter, learner visibility and the
        // DepEd weights. Identity fields (name, subject, section) belong to
        // admin, so they are deliberately not touched here — updating them from
        // a payload that no longer carries them would blank them out.
        $classroom->update([
            "quarter"    => $request->quarter ?: $classroom->quarter,
            "show_grade" => $request->show_grade ?: $classroom->show_grade,
        ] + $this->validatedWeights($request->all()));

        return response()->json(['success' => true, 'message' => 'Classroom updated'], 200);
    }

    public function storePrivateMessage(Request $request)
    {
        DB::beginTransaction();
        try {
            // Resolve class ID or fail
            $class_id = getClassId($request->class_id);
            $classroom = Classroom::with([])->findOrFail($class_id);
            // Clean up empty links before validation
            $request->merge([
                'links' => array_filter($request->input('links', []))
            ]);

            // Validate request
            $request->validate([
                'class_id' => [
                    'required',
                    function ($attribute, $value, $fail) use ($class_id) {
                        if (!$class_id || !Classroom::where('id', $class_id)->exists()) {
                            $fail('The selected class is invalid or does not exist.');
                        }
                    }
                ],
                'title' => 'required|string|max:255',
                'points' => 'nullable|integer|min:0',
                'topic' => 'nullable|max:100',
                'attachments' => 'nullable|array',
                'links' => 'nullable|array',
                'links.*' => 'url',
            ]);
            $settings = Settings::orderBy('id', 'DESC')->first();
            $baseSlug = Str::slug($settings->sy->year . '-' . $settings->sy->year2 . '-' . $request->title);
            $slug = $baseSlug;
            $counter = 1;

            // Loop to find a unique slug
            while (Classwork::where('slug', $slug)->exists()) {
                $slug = $baseSlug . '_v' . $counter;
                $counter++;
            }
            // Create the classwork first
            $classwork = PrivateMessage::create([
                'class_id' => $class_id,

            ]);

            DB::commit();
            return response()->json(['success' => true, 'message' => 'Saved successfully.'], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }


  public function storeAcademicRecords(Request $request)
{
    DB::beginTransaction();
    try {
        $class_id = getClassId($request->id);
        $grades   = $request->grades;
        $quarter  = $request->quarter;  // ✅ BAGO — kunin ang quarter

        // ✅ Validation — idagdag ang quarter
        $request->validate([
            'id'                  => 'required',
            'quarter'             => 'required|in:first,second,third',  // ✅ BAGO
            'grades'              => 'required|array|min:1',
            'grades.*.sid'        => 'required|integer',
            'grades.*.q1Grade'    => 'nullable|numeric',
            'grades.*.q2Grade'    => 'nullable|numeric',
            'grades.*.q3Grade'    => 'nullable|numeric',
            'grades.*.finalGrade' => 'nullable|numeric',
        ]);

        // ✅ Hanapin ang record PARA SA QUARTER NA ITO (hindi per classroom)
        $academic = AcademicRecords::where('class_id', $class_id)
            ->where('quarter', $quarter)  // ✅ BAGO
            ->first();

        // ✅ Bawal i-edit kung approved na
        if ($academic && $academic->status === 'approved') {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Grades for this quarter are already approved and locked.',
            ], 422);
        }

        // ✅ Bawal i-edit kung pending pa
        if ($academic && $academic->status === 'pending') {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Grades are pending admin review. Wait for approval or decline.',
            ], 422);
        }

        if (!$academic) {
            // ✅ FIRST SUBMISSION para sa quarter na ito
            $academic = AcademicRecords::create([
                'class_id' => $class_id,
                'quarter'  => $quarter,  // ✅ BAGO
                'status'   => 'pending',
            ]);
        } else {
            // ✅ RESUBMISSION (declined → pending ulit)
            $academic->update([
                'status' => 'pending',
            ]);

            // ✅ Delete old details para fresh start
            AcademicRecordDetails::where('academic_records_id', $academic->id)->delete();
        }

        // ✅ Insert new details
        foreach ($grades as $grade) {
            $finalGrade = $grade['finalGrade'] ?? null;

            AcademicRecordDetails::create([
                'academic_records_id' => $academic->id,
                'student_id'  => $grade['sid'],
                'q1_grade'    => $grade['q1Grade'] ?? null,
                'q2_grade'    => $grade['q2Grade'] ?? null,
                'q3_grade'    => $grade['q3Grade'] ?? null,
                'final_grade' => $finalGrade,
                'remarks'     => GradeHelper::remarks($finalGrade !== null ? (int) $finalGrade : null),
            ]);
        }

        // ⚠️ HUWAG nang i-set ang $classroom->status — per quarter na ang status
        // Ang lock indicator ay nasa academic_records.status na

        DB::commit();
        return response()->json([
            'success' => true,
            'message' => 'Grades submitted for admin review.',
        ], 200);

    } catch (\Exception $e) {
        DB::rollBack();
        return response()->json([
            'success' => false,
            'message' => $e->getMessage()
        ], 500);
    }
}

    private function formatCorrectAnswer($request)
    {
        switch ($request->type) {
            case 'multiple-choice':
                return $request->correctAnswer;
            case 'true-false':
                return $request->correctAnswer ? 'true' : 'false';
            case 'fill-blanks':
                return $request->correctAnswer;
            default:
                return $request->correctAnswer;
        }
    }

    // $user = auth('api')->user();
    // $student = Students::where('user_id', $user->id)->first();
    // $file = $request->file('file');
    // $extension = $file->getClientOriginalExtension();
    // $fileName = 'submission-' . time() . '-' . Str::random(10) . '.' . $extension;
    // $main_folder = $settings->sy->year . '-' . $settings->sy->year2;
    // $uploadPath = public_path("uploads/classwork/{$main_folder}/submission");
    // if (!File::isDirectory($uploadPath)) {
    //     File::makeDirectory($uploadPath, 0755, true, true);
    // }
    // $file->move($uploadPath, $fileName);

    public function storeQuestion(Request $request)
    {
        $request->validate([
            'question'    => 'required|string',
            'type'        => 'required|string|in:multiple-choice,true-false,fill-blanks,short-answer',
            'difficulty'  => 'required|string|in:easy,medium,hard',
            'image'       => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
        ]);

        $settings = Settings::latest()->first();
        if (!$settings || !$settings->sy) {
            throw new \Exception("Settings or school year not found");
        }

        $main_folder = $settings->sy->year . '-' . $settings->sy->year2;

        // ✅ If updating, fetch existing question
        $existingQuestion = $request->id ? Question::find($request->id) : null;
        $oldOptions = $existingQuestion ? json_decode($existingQuestion->options, true) : [];

        $options = [];
        $correctAnswer = '';

        // Handle different question types
        switch ($request->type) {
            case 'multiple-choice':
                $letters = ['A', 'B', 'C', 'D'];
                $options = [];

                foreach ($letters as $index => $letter) {
                    $optionKey = "option{$letter}";
                    $imageKey  = "option{$letter}Image";
                    $fileName  = null;
                    $path      = null;

                    $uploadPath = public_path("uploads/quiz-list/{$main_folder}/options");

                    if ($request->hasFile($imageKey)) {
                        $file      = $request->file($imageKey);
                        $extension = $file->getClientOriginalExtension();
                        $fileName  = 'option-' . time() . '-' . Str::random(10) . '.' . $extension;
                        $path      = "uploads/quiz-list/{$main_folder}/options/{$fileName}";

                        if (!File::isDirectory($uploadPath)) {
                            File::makeDirectory($uploadPath, 0755, true, true);
                        }

                        Storage::disk('public_root')->putFileAs(
                            dirname($path),
                            $file,
                            basename($path)
                        );
                    }

                    // ✅ If no new upload, keep old image (if exists)
                    $options[] = [
                        strtolower($letter) => $request->input($optionKey, $oldOptions[$index][strtolower($letter)] ?? ''),
                        'img' => $path ?: ($oldOptions[$index]['img'] ?? ''),
                    ];
                }

                $options = json_encode($options);
                $correctAnswer = strtolower($request->correctOption);
                break;

            case 'true-false':
                $options = json_encode([
                    ['true' => 'True'],
                    ['false' => 'False']
                ]);
                $correctAnswer = $request->correctOption === 'true' ? 'true' : 'false';
                break;

            case 'fill-blanks':
                $options = json_encode([]);
                $correctAnswer = $request->correctAnswer;
                break;

            case 'short-answer':
                $options = json_encode([]);
                $correctAnswer = $request->correctAnswer;
                break;

            default:
                $options = json_encode([]);
                $correctAnswer = '';
        }

        // Handle main question image
        $fileName2 = null;
        $path2     = null;

        if ($request->hasFile('image')) {
            $file      = $request->file('image');
            $extension = $file->getClientOriginalExtension();
            $fileName2 = 'question-' . time() . '-' . Str::random(10) . '.' . $extension;
            $path2     = "uploads/quiz-list/{$main_folder}/questions/{$fileName2}";

            // Ensure directory exists
            $uploadPath = public_path("uploads/quiz-list/{$main_folder}/questions");
            if (!File::isDirectory($uploadPath)) {
                File::makeDirectory($uploadPath, 0755, true, true);
            }

            Storage::disk('public_root')->putFileAs(
                dirname($path2),
                $file,
                basename($path2)
            );
        }

        $rubric = null;
        if ($request->type === 'short-answer' && $request->has('rubric')) {
            $decoded = json_decode($request->rubric, true);
            $rubric  = is_array($decoded) ? $decoded : null;
        }

        $questionData = [
            'question'        => $request->question,
            'type'            => $request->type,
            'options'         => $options,
            'correct_answer'  => $correctAnswer,
            'difficulty'      => $request->difficulty,
            'subject_id'      => $request->subject_id,
            'points'          => $request->points,
            'user_id'         => auth('api')->id(),
            'explanation'     => $request->explanation,
            'rubric'          => $rubric,
            'question_image'  => $path2 ?: ($existingQuestion->question_image ?? null),
        ];

        // Set sy_id and quarter from current settings only when creating
        if (!$request->id) {
            $questionData['sy_id']    = $settings->sy_id;
            $questionData['quarter'] = $settings->quarter;
        }

        $question = Question::updateOrCreate(['id' => $request->id], $questionData);

        return response()->json([
            'success' => true,
            'message' => $request->id ? 'Question updated successfully' : 'Question created successfully',
            'data'    => $question
        ]);
    }


    public function questionListWithPagiantion(Request $request)
    {
        //$class_id = getClassId($request->class_id);
        $settings = Settings::orderBy('id', 'DESC')->first();
        if (!$settings) {
            return response()->json([
                'success' => false,
                'message' => 'No setting available'
            ], 404);
        }
        $user = auth('api')->user();
        $faculty = Faculties::where('user_id', $user->id)->firstOrFail();
        $subjects = Classroom::with(['subject'])
            ->where('faculty_id', $faculty->id)
            ->where(function ($query) use ($settings) {
                $query->where('sy_id', '=', $settings->sy_id)
                    ->orWhere('quarter', '=', $settings->quarter);
            })
            ->get()
            ->map(function ($classroom) {
                return [
                    'subject_id' => $classroom->subject->id,
                ];
            });

        $page = intval($request->page ?? 0) + 1;
        $perPage = intval($request->per_page ?? 10);
        $keyword = $request->keyword;
        $type = $request->type;


        // $subjects = Classroom::with(['subject'])
        //     ->where('faculty_id', $faculty->id)
        //     ->where(function ($query) use ($settings) {
        //         $query->where('sy_id', '=', $settings->sy_id)
        //             ->orWhere('quarter', '=', $settings->quarter);
        //     })
        //     ->get()
        //     ->map(function ($classroom) {
        //         return [
        //             'subject_id' => $classroom->subject->id,
        //         ];
        //     });
        $query = Question::query();

        if (!empty($request->subject_id)) {
            $query->where('subject_id', $request->subject_id);
        }
        if ($type) {
            return response()->json([
                'questions' =>  $query->orderBy('id', 'desc')->get(),
            ]);
        }

        if ($keyword) {
            $query->where('question', 'like', '%' . $keyword . '%');
        }

        $questions = $query->orderBy('id', 'desc')
            ->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'total' => $questions->total(), // Total number of questions
            'per_page' => $questions->perPage(),
            'page' => $questions->currentPage(),
            'questions' => $questions->items(),
        ]);
    }

    public function questionList(Request $request)
    {
        $settings = Settings::orderBy('id', 'DESC')->first();

        $user     = auth('api')->user();
        $syId     = $request->sy_id     ?? $settings?->sy_id;
        $quarter = $request->quarter ?? $settings?->quarter;
        $classroomQuery = Classroom::query();
        // Faculty users only see their own classrooms
        if ($user->role === 'faculty') {
            $faculty = Faculties::where('user_id', $user->id)->first();
            if ($faculty) {
                $classroomQuery->where('faculty_id', $faculty->id);
            }
        }

        $subjectIds = $classroomQuery->pluck('subject_id')->unique();

        $query = Question::whereIn('subject_id', $subjectIds);

        if (!empty($request->subject_id)) {
            $query->where('subject_id', $request->subject_id);
        }

        if (!empty($request->keyword)) {
            $query->where('question', 'like', '%' . $request->keyword . '%');
        }

        $questions = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'questions' => $questions,
            'sy_id'     => $syId,
            'quarter'   => $quarter,
        ]);
    }




    public function manualAttendance(Request $request)
    {

        $date = $request->input('date');
        $records = $request->input('records');
        $class_id = getClassId($request->class_id);
        $classroom = Classroom::with([])->findOrFail($class_id);
        DB::beginTransaction();
        try {
            $studentIds = collect($records)->pluck('studentId');
            // Delete existing records for these students on this date
            Attendance::whereIn('student_id', $studentIds)
                ->whereDate('date_time', $date)
                ->delete();
            // Prepare new records
            $attendanceData = collect($records)
                ->filter(fn($r) => in_array($r['status'], ['present', 'late', 'absent']))
                ->map(fn($r) => [
                    'class_id' =>  $class_id,
                    'student_id' => $r['studentId'],
                    'date_time' => $date . ' ' . $r['time'],
                    'status' => $r['status'],
                    'notes' => $r['notes'],
                    'created_at' => now(),
                    'updated_at' => now(),
                    'quarter' => $classroom->quarter,
                ])->toArray();
            Attendance::insert($attendanceData);


            DB::commit();
            return response()->json([
                'message' => 'Attendance updated successfully',
                'count' => count($attendanceData)
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Failed to update attendance',
                'error' => $e->getMessage()
            ], 500);
        }
    }

      public function markNotificationRead($id)
    {
        $user = auth('api')->user();
        $student = Students::where('user_id', $user->id)->first();

        $activity = \App\Models\Activity::where('id', $id)
            ->where(function ($q) use ($student) {
                $q->where('student_id', $student->id)
                  ->orWhereNull('student_id');
            })->first();

        if ($activity) {
            $activity->update(['is_read' => true]);
            return response()->json(['success' => true]);
        }
        return response()->json(['success' => false], 404);
    }

    public function markAllNotificationsRead()
    {
        $user = auth('api')->user();
        $student = Students::where('user_id', $user->id)->first();

        \App\Models\Activity::where(function ($q) use ($student) {
            $q->where('student_id', $student->id)
              ->orWhereNull('student_id');
        })->update(['is_read' => true]);

        return response()->json(['success' => true]);
    }

    public function markAllNotificationsUnread()
    {
        $user = auth('api')->user();
        $student = Students::where('user_id', $user->id)->first();

        \App\Models\Activity::where(function ($q) use ($student) {
            $q->where('student_id', $student->id)
              ->orWhereNull('student_id');
        })->update(['is_read' => false]); // 👈 FALSE para maging UNREAD

        return response()->json(['success' => true]);
    }

    public function storeQuizzes(Request $request) {}
}
