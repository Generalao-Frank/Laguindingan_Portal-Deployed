<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClassQuizQuestions extends Model
{


    use HasFactory;
    protected $guarded = [];
    protected $table = 'class_quiz_questions';

    public function quizQuestion()
    {
        return $this->belongsTo('App\Models\QuizQuestion', 'class_quiz_id', 'id');
    }

    public function quizQuestionList()
    {
         return $this->belongsTo('App\Models\QuizQuestion', 'quiz_question_id', 'id');
    }
}
