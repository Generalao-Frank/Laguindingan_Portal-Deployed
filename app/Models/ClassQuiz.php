<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClassQuiz extends Model
{
   

    use HasFactory;
    protected $guarded = [];
    protected $table = 'class_quiz';

    public function student()
    {
        return $this->belongsTo('App\Models\Students', 'student_id', 'id')->select('id', 'fname', 'lname', 'mname', 'user_id');
    }

    public function questions()
    {
        return $this->hasMany(ClassQuizQuestions::class);
    }

    public function classwork()
    {
        return $this->belongsTo('App\Models\Classwork', 'classwork_id', 'id');
    }


}
