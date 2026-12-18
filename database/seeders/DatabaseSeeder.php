<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Order matters: grade levels come first because sections, subjects and
     * learners all hang off them.
     */
    public function run(): void
    {
        $this->call([
            GradeLevelSeeder::class,
            SubjectSeeder::class,
            SectionSeeder::class,
            SchoolAccountSeeder::class,
        ]);
    }
}
