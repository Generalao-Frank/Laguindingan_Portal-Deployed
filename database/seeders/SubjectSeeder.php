<?php

namespace Database\Seeders;

use App\Models\Subjects;
use Illuminate\Database\Seeder;

/**
 * The elementary learning areas, each with its DepEd class-record weights.
 *
 * The Written Works / Performance Tasks / Quarterly Assessment split is not
 * uniform across learning areas — languages lean on performance tasks while
 * Science and Math weigh written work more heavily.
 */
class SubjectSeeder extends Seeder
{
    public function run(): void
    {
        // [name, code, ww, pt, qa]
        $subjects = [
            ['Filipino',           'FIL', 30, 50, 20],
            ['English',            'ENG', 30, 50, 20],
            ['Mathematics',        'MATH', 40, 40, 20],
            ['Science',            'SCI', 40, 40, 20],
            ['Araling Panlipunan', 'AP',  30, 50, 20],
            ['Edukasyon sa Pagpapakatao', 'ESP', 30, 50, 20],
            ['MAPEH',              'MAPEH', 20, 60, 20],
            ['Edukasyong Pantahanan at Pangkabuhayan', 'EPP', 20, 60, 20],
            ['Mother Tongue',      'MT',  30, 50, 20],
        ];

        foreach ($subjects as [$name, $code, $ww, $pt, $qa]) {
            Subjects::updateOrCreate(
                ['subject_code' => $code],
                [
                    'subject_name' => $name,
                    'ww_weight'    => $ww,
                    'pt_weight'    => $pt,
                    'qa_weight'    => $qa,
                ],
            );
        }
    }
}
