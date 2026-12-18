<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Kinder through Grade 6.
 */
class GradeLevel extends Model
{
    use HasFactory;

    protected $guarded = [];
    protected $table = 'grade_levels';

    public function sections()
    {
        return $this->hasMany(Section::class, 'grade_level_id', 'id');
    }

    public function students()
    {
        return $this->hasMany(Students::class, 'grade_level_id', 'id');
    }

    public function subjects()
    {
        return $this->hasMany(Subjects::class, 'grade_level_id', 'id');
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('level_order');
    }
}
