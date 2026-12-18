<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Subjects extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $table = 'subjects';

    public function gradeLevel()
    {
        return $this->belongsTo(GradeLevel::class, 'grade_level_id', 'id');
    }

    /**
     * DepEd class-record weights for this learning area, as whole percents.
     *
     * @return array{ww:int, pt:int, qa:int}
     */
    public function weights(): array
    {
        return [
            'ww' => (int) ($this->ww_weight ?? 40),
            'pt' => (int) ($this->pt_weight ?? 40),
            'qa' => (int) ($this->qa_weight ?? 20),
        ];
    }
}
