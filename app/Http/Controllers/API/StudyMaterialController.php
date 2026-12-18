<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\StudyMaterial;
use App\Models\Classroom;
use App\Models\Faculties;
use App\Models\Students;
use App\Models\ClassroomStudent;
use App\Models\Activity; 
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;

class StudyMaterialController extends Controller
{
    // 1. KUNIN ANG MGA MATERIALS (Para sa Students at Teachers)
    public function index($classSlug)
    {
        $classId = getClassId($classSlug);
        $user = auth('api')->user();

        // SECURITY CHECK: Kung student, siguraduhing enrolled siya sa class na ito
        if ($user->role === 'student') {
            $student = Students::where('user_id', $user->id)->first();
            $isEnrolled = ClassroomStudent::where('class_id', $classId)
                ->where('student_id', $student->id)
                ->exists();

            if (!$isEnrolled) {
                return response()->json(['message' => 'Unauthorized. You are not enrolled in this class.'], 403);
            }
        }

        // Kunin ang materials
        $materials = StudyMaterial::where('class_id', $classId)
            ->orderBy('created_at', 'desc')
            ->get();

        // I-append ang full URL para madaling i-download ng frontend
        $materials->map(function ($material) {
            // Gagamit tayo ng asset() para makuha ang tamang URL
            $material->file_url = asset('storage/' . $material->file_path);
  $material->uploaded_date = $material->created_at->format('M d, Y h:i A'); 
            
            return $material;
        });

        return response()->json($materials);
    }

    // 2. MAG-UPLOAD NG MATERIALS (Para sa Teachers)
      
    public function store(Request $request, $classSlug)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'file' => 'required|file|max:10240|mimes:pdf,doc,docx,txt,png,jpg,jpeg,ppt,pptx,xls,xlsx'
        ]);

        try {
            $classId = getClassId($classSlug);
            $user = auth('api')->user();
            $faculty = Faculties::where('user_id', $user->id)->firstOrFail();

            // SECURITY CHECK: Siguraduhing ang teacher ay pag-aari ang class na ito
            $classroom = Classroom::where('id', $classId)->where('faculty_id', $faculty->id)->first();
            if (!$classroom) {
                return response()->json(['message' => 'Unauthorized. You do not handle this class.'], 403);
            }

            if ($request->hasFile('file')) {
                $file = $request->file('file');
                $originalName = $file->getClientOriginalName();
                $extension = $file->getClientOriginalExtension();
                
                // I-save sa storage/app/public/materials
                $path = $file->store('materials', 'public');

                $material = StudyMaterial::create([
                    'class_id' => $classId,
                    'faculty_id' => $faculty->id,
                    'title' => $request->title,
                    'description' => $request->description,
                    'file_path' => $path,
                    'file_type' => $extension,
                    'file_name' => $originalName,
                ]);

                // ✅ IDAGDAG ITO PARA MAG-NOTIFY SA STUDENTS
                Activity::create([
                    'class_id'    => $classId,
                    'student_id'  => null, // Null = para sa lahat ng students sa class
                    'type'        => 'material',
                    'title'       => 'New Reviewer: ' . $request->title,
                    'description' => 'A new study material has been uploaded for your class.',
                    'meta'        => ['file_id' => $material->id],
                    'visible_to'  => ['student'], // Mahalaga 'to para lumabas sa student feed
                ]);

                $material->file_url = asset('storage/' . $path);

                return response()->json([
                    'success' => true,
                    'message' => 'Material uploaded successfully',
                    'data' => $material
                ], 201);
            }
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    // 3. BURAHIN ANG MATERIALS (Para sa Teachers)
    public function destroy($classSlug, $id)
    {
        try {
            $classId = getClassId($classSlug);
            $user = auth('api')->user();
            $faculty = Faculties::where('user_id', $user->id)->firstOrFail();

            // Siguraduhing ang teacher ay siya ang nag-upload at pag-aari niya ang class
            $material = StudyMaterial::where('id', $id)
                ->where('class_id', $classId)
                ->where('faculty_id', $faculty->id)
                ->firstOrFail();
            
            // Burahin ang file sa storage
            if (Storage::disk('public')->exists($material->file_path)) {
                Storage::disk('public')->delete($material->file_path);
            }

            $material->delete();

            return response()->json(['success' => true, 'message' => 'Material deleted']);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Unauthorized or material not found.'], 403);
        }
    }
}