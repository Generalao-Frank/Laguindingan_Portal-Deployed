<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Makes sure there is a default school year and a `settings` row pointing at it
 * (current quarter = first). Must run before SectionSeeder, which looks up the
 * default school year.
 *
 * The quarter's dates follow the school year in the database — change them
 * in the `settings` table if you want the "current" quarter to be today.
 */
class SchoolYearSeeder extends Seeder
{
    public function run(): void
    {
        $sy = DB::table('school_year')->orderByDesc('default')->orderBy('id')->first();

        if (! $sy) {
            $id = DB::table('school_year')->insertGetId([
                'year'       => 2024,
                'year2'      => 2025,
                'default'    => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $sy = DB::table('school_year')->find($id);
        } elseif (! $sy->default) {
            DB::table('school_year')->where('id', $sy->id)->update(['default' => 1]);
        }

        $values = [
            'sy_id'      => $sy->id,
            'quarter'    => 'first',
            'start_date' => Carbon::create($sy->year, 6, 10)->toDateString(),
            'end_date'   => Carbon::create($sy->year, 8, 30)->toDateString(),
            'updated_at' => now(),
        ];

        $existing = DB::table('settings')->orderBy('id')->first();

        if ($existing) {
            DB::table('settings')->where('id', $existing->id)->update($values);
        } else {
            DB::table('settings')->insert($values + ['created_at' => now()]);
        }
    }
}
