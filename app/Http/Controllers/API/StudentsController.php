<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Students;
use App\Models\Users;
use Illuminate\Support\Facades\File;
use Maatwebsite\Excel\Facades\Excel;
use App\Imports\StudentsImport;
use App\Models\GradeLevel;
use App\Models\Section;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;


class StudentsController extends Controller
{

    public function index(Request $request)
    {
        $type = $request->input('type', 'all');
        $perPage = $request->input('per_page', 10);
        $page = max(intval($request->input('page', 0)), 0) + 1;
        $filters = $request->input('filter', []);

        $query = Students::with(['user:id,email,image', 'gradeLevel:id,name,level_order', 'section:id,name'])
            ->whereHas('user', fn($q) => $q->where('id', '!=', 0));

        $authUser = auth('api')->user();
        $isAdmin = $authUser && $authUser->role === 'admin';

        if ($type === 'faculty' && !$isAdmin) {
            $faculty = \App\Models\Faculty::where('user_id', $authUser->id)->first();

            $setting = DB::table('settings')->first();

            $classroomIds = $faculty
                ? \App\Models\Classroom::where('faculty_id', $faculty->id)
                    ->where('sy_id', $setting->sy_id)
                    ->when(!empty($filters['subject_id']), fn($q) => $q->where('subject_id', $filters['subject_id']))
                    ->pluck('id')
                : collect();

            $enrolledStudentIds = \App\Models\ClassroomStudent::whereIn('class_id', $classroomIds)
                ->pluck('student_id')
                ->unique();

            $query->whereIn('id', $enrolledStudentIds);
        }

        if (!empty($filters['keywords'])) {
            $keyword = $filters['keywords'];
            $query->where(function ($q) use ($keyword) {
                $q->whereRaw("CONCAT_WS('', fname, lname, mname) LIKE ?", ["%{$keyword}%"])
                  ->orWhereHas('user', fn($u) => $u->where('email', 'like', "%{$keyword}%"));
            });
        }

        if (!empty($filters['grade_level_id'])) {
            $query->where('grade_level_id', $filters['grade_level_id']);
        }

        if (!empty($filters['section_id'])) {
            $query->where('section_id', $filters['section_id']);
        }

        $totalRecords = (clone $query)->count();

        $students = $query
            ->offset(($page - 1) * $perPage)
            ->limit($perPage)
            ->get()
            ->map(fn($s) => array_merge($s->toArray(), [
                'email'       => $s->user?->email,
                'image'       => $s->user?->image,
                'grade_level' => $s->gradeLevel?->name,
                'section'     => $s->section?->name,
            ]));

        return response()->json([
            'total'    => $totalRecords,
            'per_page' => $perPage,
            'page'     => $page,
            'students' => $students,
        ]);
    }


    public function store(Request $request)
    {
        DB::beginTransaction();
        $check = Users::whereEmail($request->email)->first();

        if ($check) {
            if ($check->id != $request->user_id) {
                return response()->json(['result' => false, 'message' => "Email is not available!"], 500);
            }
        }
        $fname = strtoupper($request->fname);
        $lname = strtoupper($request->lname);
        $mname = '';
        if (isset($request->mname)) {
            if ($request->mname != 'undefined')
                $mname = strtoupper($request->mname);
        }

        $phone = '';
        if (isset($request->phone)) {
            if ($request->phone != 'undefined')
                $phone = strtoupper($request->phone);
        }
        try {

            if (isset($request->id)) {
                $student = Students::find($request->id);

                if (!$student) {
                    return response()->json(['result' => false, 'message' => "Data did not match!"], 500);
                }

                $user = Users::find($student->user_id);

                if (!$user) {
                    return response()->json(['result' => false, 'message' => "User not found!"], 500);
                }

                // Update student
                $student->update([
                    'fname' => $request->fname,
                    'mname' => $mname ?? null,
                    'lname' => $request->lname,
                    'phone' => $phone ?? null,
                    'email' => $request->email,
                    'lrn' => $request->lrn,
                    'grade_level_id' => $request->grade_level_id,
                    'section_id' => $request->section_id,
                    'gender' => $request->gender,
                    'dob' => $request->dob,
                    'guardian_name' => $request->guardian_name,
                ]);
                $updateData = [
                    'email' => $request->email,
                    'name' => trim(($fname ?? '') . ' ' . ($lname ?? '')),
                ];

                if (!empty($request->password)) {
                    $updateData['password'] = bcrypt($request->password);
                }

                $user->update($updateData);

                // if ($request->hasFile('image')) {
                //     $image = $request->file('image');
                //     $fileName = $user->image ?: $student->id . '.jpg';

                //     $image->move(public_path('uploads/profile'), $fileName);

                //     $student->image = $fileName;
                //     $user->save();
                // }

                if ($request->hasFile('image')) {
                    try {
                        $image = $request->file('image');
                        $uploadPath = public_path('uploads/profile');
                        if (!File::isDirectory($uploadPath)) {
                            File::makeDirectory($uploadPath, 0755, true);
                        }
                        if ($user->image && File::exists($uploadPath . '/' . $user->image)) {
                            File::delete($uploadPath . '/' . $user->image);
                        }
                        $fileName = $student->id . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $image->getClientOriginalExtension();
                        $image->move($uploadPath, $fileName);
                        $user->update(['image' => $fileName]);
                    } catch (\Exception $e) {
                        \Log::error('Image upload failed: ' . $e->getMessage());
                        return false;
                    }
                }
                DB::commit();

                return response()->json(['success' => true, 'message' => "Updated successfully"], 200);
            }



            $fileName = '';

            // First create the user
            $user = Users::create([
                "name" => $fname . ' ' . $lname,
                "email" => $request->email,
                "role" => 'student',
                "image" => $fileName, // Will be empty initially
                "password" => bcrypt($request->password),
            ]);

            // Then create the student
            $student = Students::create([
                "user_id" => $user->id,
                "fname" => $fname,
                "lname" => $lname,
                "mname" => $mname,
                "phone" => $phone,
                "email" => $request->email,
                "lrn" => $request->lrn,
                "grade_level_id" => $request->grade_level_id,
                "section_id" => $request->section_id,
                "gender" => $request->gender,
                "dob" => $request->dob,
                "guardian_name" => $request->guardian_name,
            ]);

            if ($request->hasFile('image')) {
                try {
                    $image = $request->file('image');
                    $uploadPath = public_path('uploads/profile');
                    if (!File::isDirectory($uploadPath)) {
                        File::makeDirectory($uploadPath, 0755, true);
                    }
                    if ($user->image && File::exists($uploadPath . '/' . $user->image)) {
                        File::delete($uploadPath . '/' . $user->image);
                    }
                    $fileName = $student->id . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $image->getClientOriginalExtension();
                    $image->move($uploadPath, $fileName);
                    $user->update(['image' => $fileName]);
                } catch (\Exception $e) {
                    \Log::error('Image upload failed: ' . $e->getMessage());
                    return false;
                }
            }
            DB::commit();
            return response()->json(['success' => true, 'message' => "saved"], 200);
        } catch (\Exception $e) {
            DB::rollback();
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function import(Request $request)
    {
        try {
            $request->validate([
                'file' => 'required|mimes:xlsx,xls,csv|max:5120'
            ]);

            $rawData = Excel::toArray(new StudentsImport, $request->file('file'))[0];

            // Remove header row if exists
            $headers = $rawData[0] ?? [];
            if (isset($headers[0])) {
                array_shift($rawData);
            }

            $results = [
                'rows' => [],
                'summary' => [
                    'total' => 0,
                    'valid' => 0,
                    'errors' => 0,
                    'would_create' => 0,
                    'would_update' => 0,
                ]
            ];

            foreach ($rawData as $index => $row) {
                $rowNumber = $index + 2;
                // Sheet columns: LRN, First, Last, Middle, Email, Guardian phone, Grade level
                $lrn = $row[0] ?? 'N/A';
                $gradeLevel = GradeLevel::where('name', $row[6])
                    ->orWhere('code', $row[6])
                    ->first();

                $rowResult = [
                    'row_number' => $rowNumber - 1,
                    'lrn' => $lrn,
                    'fname' => $row[1] ?? null,
                    'lname' => $row[2] ?? null,
                    'mname' => $row[3] ?? null,
                    'email' => $row[4] ?? null,
                    'phone' => $row[5] ?? null,
                    'grade_level_id' => $gradeLevel->id ?? null,
                    'status' => 'error',
                    'message' => null
                ];

                try {
                    // Validate required fields
                    if (empty($row[0]) || empty($row[1]) || empty($row[2]) || empty($row[4]) || empty($row[6])) {
                        throw new \Exception("Missing required fields");
                    }

                    if (!$gradeLevel) {
                        throw new \Exception("Grade level '{$row[6]}' not found");
                    }
                    $rowResult['grade_level'] = $gradeLevel->name;

                    $existingStudent = Students::where('lrn', $row[0])
                        ->orWhere('email', $row[4])
                        ->first();

                    if ($existingStudent) {
                        $rowResult['status'] = 'would_update';
                        $results['summary']['would_update']++;
                    } else {
                        $rowResult['status'] = 'would_create';
                        $results['summary']['would_create']++;
                    }

                    $results['summary']['valid']++;
                    $rowResult['message'] = 'Valid record';
                } catch (\Exception $e) {
                    $results['summary']['errors']++;
                    $rowResult['message'] = $e->getMessage();
                }

                $results['rows'][] = $rowResult;
            }

            $results['summary']['total'] = count($rawData);

            return response()->json([
                'success' => true,
                'data' => $results,
                'message' => 'Preview generated successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'File processing failed: ' . $e->getMessage()
            ], 500);
        }
    }

    public function saveImport(Request $request)
    {
        DB::beginTransaction();
        try {
            $students = $request->students;
            $results = ['created' => 0, 'updated' => 0, 'errors' => []];

            foreach ($students as $studentData) {
                try {
                    $lrn = $studentData['lrn'];
                    $email = $studentData['email'];

                    // Check if the learner exists (by LRN OR email)
                    $existingStudent = Students::where('lrn', $lrn)
                        ->orWhere('email', $email)
                        ->first();

                    $existingUser = Users::where('email', $email)
                        ->first();

                    if ($existingStudent || $existingUser) {
                        // **Update existing student**
                        $user = Users::find($existingStudent->user_id);
                        if ($user) {
                            $user->update([
                                'name' => $studentData['fname'] . ' ' . $studentData['lname'],
                                'email' => $email,
                            ]);
                        }

                        $existingStudent->update([
                            'fname' => $studentData['fname'],
                            'lname' => $studentData['lname'],
                            'mname' => $studentData['mname'],
                            'phone' => $studentData['phone'],
                            'email' => $email,
                            'grade_level_id' => $studentData['grade_level_id'] ?? null,
                            'section_id' => $studentData['section_id'] ?? null,
                        ]);

                        $results['updated']++;
                    } else {
                        // **Create new student**
                        $user = Users::create([
                            'name' => $studentData['fname'] . ' ' . $studentData['lname'],
                            'email' => $email,
                            'role' => 'student',
                            'password' => bcrypt('password123'),
                        ]);

                        Students::create([
                            'user_id' => $user->id,
                            'lrn' => $lrn,
                            'fname' => $studentData['fname'],
                            'lname' => $studentData['lname'],
                            'mname' => $studentData['mname'],
                            'phone' => $studentData['phone'],
                            'email' => $email,
                            'grade_level_id' => $studentData['grade_level_id'] ?? null,
                            'section_id' => $studentData['section_id'] ?? null,
                        ]);

                        $results['created']++;
                    }
                } catch (\Exception $e) {
                    $results['errors'][] = "Learner $lrn: " . $e->getMessage();
                }
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Learners processed successfully',
                'results' => $results,
            ]);
        } catch (\Exception $e) {
            DB::rollBack(); // Rollback if any major error occurs
            return response()->json([
                'success' => false,
                'message' => 'Transaction failed!',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(), // Debugging
            ], 500);
        }
    }

    public function promote(Request $request)
    {
        $request->validate([
            'student_ids' => 'required|array|min:1',
            'student_ids.*' => 'integer',
        ]);

        $levels = GradeLevel::orderBy('level_order')->get()->values();
        $nextByLevelId = [];
        foreach ($levels as $index => $level) {
            $nextByLevelId[$level->id] = $levels[$index + 1] ?? null;
        }

        $sectionsByLevel = Section::get()->groupBy('grade_level_id');

        $students = Students::whereIn('id', $request->student_ids)->get();

        $promoted = 0;
        $graduating = 0;
        $noLevel = 0;

        DB::beginTransaction();
        try {
            foreach ($students as $student) {
                if (!$student->grade_level_id || !isset($nextByLevelId[$student->grade_level_id])) {
                    $noLevel++;
                    continue;
                }

                $next = $nextByLevelId[$student->grade_level_id];
                if (!$next) {
                    $graduating++;
                    continue;
                }

                $nextSections = $sectionsByLevel->get($next->id, collect());
                $student->update([
                    'grade_level_id' => $next->id,
                    'section_id' => $nextSections->count() === 1
                        ? $nextSections->first()->id
                        : null,
                ]);
                $promoted++;
            }
            DB::commit();
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'promoted' => $promoted,
            'graduating' => $graduating,
            'no_level' => $noLevel,
        ]);
    }
}
