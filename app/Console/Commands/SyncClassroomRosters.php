<?php

namespace App\Console\Commands;

use App\Models\Classroom;
use App\Services\ClassroomRoster;
use Illuminate\Console\Command;

class SyncClassroomRosters extends Command
{
    protected $signature = 'roster:sync {--sy= : Limit to one school year id}';

    protected $description = 'Enrol every section\'s learners into that section\'s classrooms (additive — nothing is removed)';

    public function handle(): int
    {
        $classrooms = Classroom::when($this->option('sy'), fn($q, $sy) => $q->where('sy_id', $sy))
            ->whereNotNull('section_id')
            ->get(['id', 'section_id', 'class_name']);

        if ($classrooms->isEmpty()) {
            $this->warn('No classrooms with a section to sync.');
            return self::SUCCESS;
        }

        $created = ClassroomRoster::syncClassrooms($classrooms);

        $this->info("Synced {$classrooms->count()} classroom(s); {$created} enrolment(s) created.");

        return self::SUCCESS;
    }
}
