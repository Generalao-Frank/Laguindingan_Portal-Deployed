<?php

namespace Database\Seeders;

use App\Models\GradeLevel;
use App\Models\Schoolyear;
use App\Models\Section;
use Illuminate\Database\Seeder;

/**
 * One starter section per grade level, named after the usual Philippine
 * elementary convention of flowers and national heroes.
 */
class SectionSeeder extends Seeder
{
    public function run(): void
    {
        $syId = Schoolyear::query()->orderByDesc('default')->value('id');

        $names = [
            'K'  => 'Masipag',
            'G1' => 'Sampaguita',
            'G2' => 'Rosal',
            'G3' => 'Ilang-Ilang',
            'G4' => 'Rizal',
            'G5' => 'Bonifacio',
            'G6' => 'Mabini',
        ];

        foreach (GradeLevel::ordered()->get() as $level) {
            $name = $names[$level->code] ?? 'Section A';

            Section::updateOrCreate(
                ['grade_level_id' => $level->id, 'name' => $name, 'sy_id' => $syId],
                ['room' => "Room {$level->code}-1"],
            );
        }
    }
}
