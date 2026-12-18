<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\GradeLevel;
use App\Models\Schoolyear;
use App\Models\Section;
use Illuminate\Http\Request;

/**
 * The school's structure: grade levels (Kinder–Grade 6) and the sections
 * inside them. Replaces the old college/department endpoints.
 */
class SchoolStructureController extends Controller
{
    public function gradeLevels()
    {
        return response()->json([
            'result'       => true,
            'grade_levels' => GradeLevel::ordered()->get(),
        ]);
    }

    public function sections(Request $request)
    {
        $sections = Section::with(['gradeLevel:id,name,level_order', 'adviser:id,fname,lname'])
            ->when(
                $request->filled('grade_level_id'),
                fn($q) => $q->where('grade_level_id', $request->grade_level_id),
            )
            ->withCount('students')
            ->get()
            // Order by grade level first so pickers read Kinder → Grade 6.
            ->sortBy(fn($s) => [$s->gradeLevel->level_order ?? 99, $s->name])
            ->values();

        return response()->json([
            'result'   => true,
            'sections' => $sections,
        ]);
    }

    /**
     * Create or update a school year (e.g. 2026–2027).
     */
    public function storeSchoolYear(Request $request)
    {
        $data = $request->validate([
            'id'    => 'nullable|integer|exists:school_year,id',
            'year'  => 'required|integer|digits:4',
            'year2' => 'required|integer|digits:4|gt:year',
        ]);

        $sy = Schoolyear::updateOrCreate(
            ['id' => $data['id'] ?? null],
            ['year' => $data['year'], 'year2' => $data['year2']],
        );

        return response()->json([
            'result'     => true,
            'message'    => empty($data['id']) ? 'School year created' : 'School year updated',
            'schoolyear' => $sy,
        ]);
    }

    public function storeSection(Request $request)
    {
        $data = $request->validate([
            'id'             => 'nullable|integer|exists:sections,id',
            'grade_level_id' => 'required|integer|exists:grade_levels,id',
            'name'           => 'required|string|max:60',
            'sy_id'          => 'nullable|integer|exists:school_year,id',
            'adviser_id'     => 'nullable|integer|exists:faculty,id',
            'room'           => 'nullable|string|max:60',
        ]);

        $section = Section::updateOrCreate(
            ['id' => $data['id'] ?? null],
            collect($data)->except('id')->all(),
        );

        return response()->json([
            'result'  => true,
            'message' => empty($data['id']) ? 'Section created' : 'Section updated',
            'section' => $section->load('gradeLevel'),
        ]);
    }
}
