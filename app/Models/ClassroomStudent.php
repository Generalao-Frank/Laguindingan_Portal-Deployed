<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClassroomStudent extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $table = 'classroom_students';

    public function student()
    {
        return $this->belongsTo('App\Models\Students', 'student_id');
    }

    public function classroom()
    {
        return $this->belongsTo('App\Models\Classroom', 'class_id', 'id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
