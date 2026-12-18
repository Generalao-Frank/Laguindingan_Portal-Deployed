<?php

namespace Database\Seeders;

use App\Models\GradeLevel;
use Illuminate\Database\Seeder;

class GradeLevelSeeder extends Seeder
{
    public function run(): void
    {
        $levels = [
            ['name' => 'Kinder',  'code' => 'K',  'level_order' => 0],
            ['name' => 'Grade 1', 'code' => 'G1', 'level_order' => 1],
            ['name' => 'Grade 2', 'code' => 'G2', 'level_order' => 2],
            ['name' => 'Grade 3', 'code' => 'G3', 'level_order' => 3],
            ['name' => 'Grade 4', 'code' => 'G4', 'level_order' => 4],
            ['name' => 'Grade 5', 'code' => 'G5', 'level_order' => 5],
            ['name' => 'Grade 6', 'code' => 'G6', 'level_order' => 6],
        ];

        foreach ($levels as $level) {
            GradeLevel::updateOrCreate(['code' => $level['code']], $level);
        }
    }
}
