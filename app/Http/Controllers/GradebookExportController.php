<?php

namespace App\Http\Controllers;

use App\Exports\ArrayExport;
use App\Models\Classroom;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Downloadable class record (.xlsx) for a classroom. Reuses the exact grade
 * math from ClassroomController::classWorkGradesheet so exported numbers
 * always match the on-screen class record.
 */
class GradebookExportController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:sanctum');
    }

    public function export($classSlug)
    {
        $user = auth('api')->user();
        if (!in_array($user->role ?? '', ['faculty', 'admin'])) {
            return response()->json(['success' => false, 'message' => 'Not authorized.'], 403);
        }

        $classId = getClassId($classSlug);
        $classroom = Classroom::with(['subject', 'sy'])->findOrFail($classId);

        $gradesheet = app(ClassroomController::class)->classWorkGradesheet($classSlug);
        $data = $gradesheet->getData(true);

        if (empty($data['success'])) {
            return response()->json(['success' => false, 'message' => 'Could not build the class record.'], 500);
        }

        $weights = $data['weights'] ?? ['ww' => 40, 'pt' => 40, 'qa' => 20];

        // One block of columns per quarter: each component's Percentage Score
        // and Weighted Score, then the Initial and Quarterly grades.
        $rows = [];
        foreach ($data['student_with_grades'] ?? [] as $row) {
            $line = [
                $row['number'] ?? '',
                $row['lrn'] ?? '',
                $row['studentName'] ?? '',
            ];

            foreach (['first', 'second', 'third'] as $quarter) {
                $q = $row['quarters'][$quarter] ?? [];
                foreach (['ww', 'pt', 'qa'] as $component) {
                    $c = $q['components'][$component] ?? [];
                    $line[] = $c['total'] ?? 0;
                    $line[] = $c['earned'] ?? 0;
                    $line[] = $c['percentageScore'] ?? 0;
                    $line[] = $c['weightedScore'] ?? 0;
                }
                $line[] = $q['initialGrade'] ?? '-';
                $line[] = $q['quarterlyGrade'] ?? '-';
            }

            $line[] = $row['finalGrade'] ?? '-';
            $line[] = $row['descriptor'] ?? '';
            $line[] = $row['remarks'] ?? '';

            $rows[] = $line;
        }

        $headings = ['#', 'LRN', "Learner's Name"];

        $componentLabels = [
            'ww' => "Written Works ({$weights['ww']}%)",
            'pt' => "Performance Tasks ({$weights['pt']}%)",
            'qa' => "Quarterly Assessment ({$weights['qa']}%)",
        ];

        foreach (['first' => '1st Quarter', 'second' => '2nd Quarter', 'third' => '3rd Quarter'] as $label) {
            foreach ($componentLabels as $component) {
                $headings[] = "{$label} · {$component} HPS";
                $headings[] = "{$label} · {$component} Total";
                $headings[] = "{$label} · {$component} PS";
                $headings[] = "{$label} · {$component} WS";
            }
            $headings[] = "{$label} · Initial Grade";
            $headings[] = "{$label} · Quarterly Grade";
        }

        $headings[] = 'Final Grade';
        $headings[] = 'Descriptor';
        $headings[] = 'Remarks';


        $sy = isset($classroom->sy) ? $classroom->sy->year . '-' . $classroom->sy->year2 : 'sy';
        $filename = 'class-record-' . $classroom->slug . '-' . $sy . '.xlsx';

        return Excel::download(new ArrayExport($headings, $rows), $filename);
    }
}
