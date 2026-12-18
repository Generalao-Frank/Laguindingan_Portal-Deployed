<?php

use App\Models\Classroom;
use App\Models\Classwork;
use App\Models\Activity;
use App\Models\Students;


if (!function_exists('getClassId')) {
    function getClassId($slug)
    {
        $classroom = Classroom::where('slug', $slug)->first();

        if (!$classroom) {
            abort(404, 'Classroom not found');
        }

        return $classroom->id;
    }

    function getClassWorkId($slug)
    {
        $classroom = Classwork::where('slug', $slug)->first();

        if (!$classroom) {
            // If not found, you can throw a 404 or custom error
            abort(404, 'Classwork not found');
        }

        return $classroom;
    }
}

if (!function_exists('logActivity')) {
    /**
     * Record a classroom activity (student submit / message / upload / etc.).
     *
     * Usage:
     *   logActivity([
     *     'class_id'   => $classId,         // resolved id (not slug)
     *     'type'       => 'submit',         // submit|message|quiz|group|attendance|upload
     *     'title'      => 'Assignment Submitted',
     *     'description'=> 'John submitted Math Homework #5',
     *     'student_id' => $studentId,       // optional
     *     'meta'       => ['classwork_id' => 12],   // optional json
     *     'visible_to' => ['faculty'],      // optional json (defaults to faculty)
     *   ]);
     *
     * @return \App\Models\Activity|null
     */
    function logActivity(array $data)
    {
        try {
            $user = auth('api')->user();

            // Resolve the acting student automatically when a student is logged in
            $studentId = $data['student_id'] ?? null;
            if (!$studentId && $user && ($user->role ?? null) === 'student') {
                $studentId = optional(Students::where('user_id', $user->id)->first())->id;
            }

            return Activity::create([
                'class_id'    => $data['class_id'] ?? null,
                'student_id'  => $studentId,
                'user_id'     => $data['user_id'] ?? ($user->id ?? null),
                'type'        => $data['type'] ?? 'general',
                'title'       => $data['title'] ?? '',
                'description' => $data['description'] ?? null,
                'meta'        => $data['meta'] ?? null,
                'visible_to'  => $data['visible_to'] ?? ['faculty'],
            ]);
        } catch (\Throwable $e) {
            // Activity logging must never break the primary action
            \Log::warning('logActivity failed: ' . $e->getMessage());
            return null;
        }
    }
}