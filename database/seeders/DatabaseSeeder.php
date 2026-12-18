<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Order matters:
     *  - the school year (and settings) come first because sections are created in it;
     *  - grade levels come before sections, subjects and learners, which hang off them;
     *  - classrooms need teachers and learners; quizzes need subjects and teachers;
     *  - classwork needs classrooms and quizzes; grades need classwork scores.
     */
    public function run(): void
    {
        $this->call([
            SchoolYearSeeder::class,
            GradeLevelSeeder::class,
            SubjectSeeder::class,
            SectionSeeder::class,
            SchoolAccountSeeder::class,
            ClassroomSeeder::class,
            QuizSeeder::class,
            ClassworkSeeder::class,
            GradeRecordSeeder::class,
            ActivitySeeder::class,
        ]);
    }
}
