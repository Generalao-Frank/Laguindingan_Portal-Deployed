<?php

namespace Database\Seeders;

use App\Models\Faculty;
use App\Models\GradeLevel;
use App\Models\Section;
use App\Models\Students;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * A minimal but working school: one admin, one teacher per grade level who also
 * advises that level's section, and a handful of learners in each section.
 *
 * Every account uses the password "password" — this is development seed data.
 */
class SchoolAccountSeeder extends Seeder
{
    /** Sample learner names, cycled per section. */
    private const LEARNERS = [
        ['Andrea', 'Bautista', 'female'],
        ['Miguel', 'Santos', 'male'],
        ['Sofia', 'Reyes', 'female'],
        ['Gabriel', 'Cruz', 'male'],
        ['Isabella', 'Garcia', 'female'],
        ['Rafael', 'Mendoza', 'male'],
        ['Angelica', 'Torres', 'female'],
        ['Joshua', 'Ramos', 'male'],
    ];

    private const TEACHERS = [
        'K'  => ['Maria', 'Dela Cruz'],
        'G1' => ['Ana', 'Villanueva'],
        'G2' => ['Jose', 'Aquino'],
        'G3' => ['Rosa', 'Fernandez'],
        'G4' => ['Pedro', 'Castillo'],
        'G5' => ['Luz', 'Domingo'],
        'G6' => ['Ramon', 'Navarro'],
    ];

    public function run(): void
    {
        $this->createAdmin();

        $lrnCounter = 1;

        foreach (GradeLevel::ordered()->get() as $level) {
            $section = Section::where('grade_level_id', $level->id)->first();
            if (! $section) {
                continue;
            }

            $teacher = $this->createTeacher($level->code);

            // The grade-level teacher also advises the section.
            $section->update(['adviser_id' => $teacher->id]);

            foreach (self::LEARNERS as [$fname, $lname, $gender]) {
                $this->createLearner($level, $section, $fname, $lname, $gender, $lrnCounter++);
            }
        }
    }

    private function createAdmin(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@school.edu.ph'],
            [
                'name'     => 'School Administrator',
                'role'     => 'admin',
                'password' => Hash::make('password'),
                'status'   => 'active',
            ],
        );
    }

    private function createTeacher(string $levelCode): Faculty
    {
        [$fname, $lname] = self::TEACHERS[$levelCode] ?? ['Teacher', $levelCode];
        $email = strtolower("{$fname}.{$lname}") . '@school.edu.ph';
        $email = str_replace(' ', '', $email);

        $user = User::updateOrCreate(
            ['email' => $email],
            [
                '   ame'     => "{$fname} {$lname}",
                'role'     => 'faculty',
                'password' => Hash::make('password'),
                'status'   => 'active',
            ],
        );

        return Faculty::updateOrCreate(
            ['user_id' => $user->id],
            ['fname' => $fname, 'lname' => $lname],
        );
    }

    private function createLearner(
        GradeLevel $level,
        Section $section,
        string $fname,
        string $lname,
        string $gender,
        int $counter,
    ): void {
        $email = strtolower("{$fname}.{$lname}.{$level->code}") . '@learner.school.edu.ph';
        $email = str_replace(' ', '', $email);

        $user = User::updateOrCreate(
            ['email' => $email],
            [
                'name'     => "{$fname} {$lname}",
                'role'     => 'student',
                'password' => Hash::make('password'),
                'status'   => 'active',
            ],
        );

        Students::updateOrCreate(
            ['email' => $email],
            [
                'user_id'        => $user->id,
                'grade_level_id' => $level->id,
                'section_id'     => $section->id,
                // 12-digit LRN, sequential for seed data.
                'lrn'            => str_pad((string) (136000000000 + $counter), 12, '0', STR_PAD_LEFT),
                'fname'          => $fname,
                'lname'          => $lname,
                'gender'         => $gender,
            ],
        );
    }
}
