<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClassworkScores extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $table = 'classwork_scores';

    public function student()
    {
        return $this->belongsTo(Students::class, 'student_id');
    }

    public function classwork()
    {
        return $this->belongsTo(Classwork::class, 'classwork_id');
    }
}
