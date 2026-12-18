<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Students extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $table = 'students';

    public function user()
    {
        return $this->belongsTo(User::class,  'user_id', 'id');
    }

    public function gradeLevel()
    {
        return $this->belongsTo(GradeLevel::class, 'grade_level_id', 'id');
    }

    public function section()
    {
        return $this->belongsTo(Section::class, 'section_id', 'id');
    }
    
//new
    public function getFormattedRollNumberAttribute()
{
    return $this->roll_number ? str_pad($this->roll_number, 4, '0', STR_PAD_LEFT) : '—';
}

public function hasRollNumber()
{
    return !empty($this->roll_number);
}
}
