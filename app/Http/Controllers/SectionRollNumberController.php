<?php

namespace App\Http\Controllers;

use App\Models\Students;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SectionRollNumberController extends Controller
{
    /**
     * Auto-generate roll numbers for students in a section.
     *
     * Rules:
     *  - Only students WITHOUT a roll_number are processed.
     *  - Sort: Male first, then Female; alphabetical by last_name, first_name.
     *  - Assign: 0001, 0002, ... continuing from GLOBAL MAX(existing) + 1.
     *  - Late enrollees / transferees: MAX + 1 (no reshuffle).
     */
    public function generate($sectionId)
    {
        // ✅ Only students without RN in this section
        $students = Students::where('section_id', $sectionId)
            ->whereNull('roll_number')
            ->get();

        if ($students->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'No students without a roll number in this section.',
            ], 422);
        }

        // ✅ Standard DepEd sorting
        $sorted = $students->sortBy([
            fn($a, $b) => ($a->gender === 'male' ? 0 : 1) <=> ($b->gender === 'male' ? 0 : 1),
            fn($a, $b) => strcasecmp($a->lname ?? '', $b->lname ?? ''),
            fn($a, $b) => strcasecmp($a->fname ?? '', $b->fname ?? ''),
        ])->values();

        // ✅ GLOBAL MAX — kuhaa ang pinaka-taas nga RN sa TIBUOK school
        // (dili lang sa section, para walay duplicate)
        $maxExisting = Students::whereNotNull('roll_number')
            ->selectRaw('MAX(CAST(roll_number AS UNSIGNED)) as max_rn')
            ->value('max_rn') ?? 0;

        $seq = (int) $maxExisting;

        DB::transaction(function () use ($sorted, &$seq) {
            foreach ($sorted as $student) {
                $seq++;
                $student->roll_number = str_pad($seq, 4, '0', STR_PAD_LEFT);
                $student->save();
            }
        });

        return response()->json([
            'success' => true,
            'message' => $sorted->count() . ' roll number(s) generated.',
            'count'   => $sorted->count(),
        ]);
    }
}