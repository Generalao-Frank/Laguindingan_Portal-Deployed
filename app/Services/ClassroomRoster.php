<?php

namespace App\Services;

use App\Models\Classroom;
use App\Models\ClassroomStudent;
use App\Models\Students;
use Illuminate\Support\Collection;

/**
 * Bulk "enrol this section" helper.
 *
 * Rosters are set by admin, one class at a time — see ClassroomRosterController.
 * This is the shortcut behind the drawer's "Enrol whole section" button and the
 * `roster:sync` command; nothing here runs on its own.
 *
 * Every method is additive: it only ever inserts missing enrolment rows, never
 * deletes, so it can't wipe the final grades and quarter comments those rows
 * carry. Removing a learner is an explicit admin action.
 */
class ClassroomRoster
{
    /** Enrol the section's learners into one classroom. Returns rows created. */
    public static function syncClassroom(Classroom $classroom): int
    {
        return static::syncClassrooms([$classroom]);
    }

    /**
     * Bulk variant — three queries regardless of how many classrooms are passed.
     *
     * @param  iterable<Classroom>  $classrooms
     */
    public static function syncClassrooms($classrooms): int
    {
        $classrooms = Collection::make($classrooms)->filter(fn($c) => $c && $c->section_id);

        if ($classrooms->isEmpty()) {
            return 0;
        }

        $studentsBySection = Students::whereIn('section_id', $classrooms->pluck('section_id')->unique()->all())
            ->get(['id', 'section_id'])
            ->groupBy('section_id');

        if ($studentsBySection->isEmpty()) {
            return 0;
        }

        $enrolled = ClassroomStudent::whereIn('class_id', $classrooms->pluck('id')->all())
            ->get(['class_id', 'student_id'])
            ->groupBy('class_id')
            ->map(fn($rows) => $rows->pluck('student_id')->flip());

        $now  = now();
        $rows = [];

        foreach ($classrooms as $classroom) {
            $already = $enrolled->get($classroom->id) ?? collect();

            foreach ($studentsBySection->get($classroom->section_id) ?? [] as $student) {
                if ($already->has($student->id)) {
                    continue;
                }
                $rows[] = [
                    'class_id'   => $classroom->id,
                    'student_id' => $student->id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        if ($rows) {
            ClassroomStudent::insert($rows);
        }

        return count($rows);
    }
}
