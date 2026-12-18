<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * One homeroom group inside a grade level — "Grade 3 - Sampaguita".
 */
class Section extends Model
{
    use HasFactory;

    protected $guarded = [];
    protected $table = 'sections';

    public function gradeLevel()
    {
        return $this->belongsTo(GradeLevel::class, 'grade_level_id', 'id');
    }

    public function adviser()
    {
        return $this->belongsTo(Faculty::class, 'adviser_id', 'id');
    }

    public function sy()
    {
        return $this->belongsTo(Schoolyear::class, 'sy_id', 'id');
    }

    public function students()
    {
        return $this->hasMany(Students::class, 'section_id', 'id');
    }

    public function classrooms()
    {
        return $this->hasMany(Classroom::class, 'section_id', 'id');
    }

    /** "Grade 3 - Sampaguita" for display in pickers and headers. */
    public function getFullNameAttribute(): string
    {
        $level = $this->gradeLevel?->name;

        return $level ? "{$level} - {$this->name}" : $this->name;
    }
}
