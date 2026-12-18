<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Quiz extends Model
{
    use HasFactory, SoftDeletes;
   
   protected $table = 'quizzes';

    protected $fillable = [
        'created_by',
        'title',
        'description',
        'quiz_image',
        'category',
        'difficulty',
        'time_limit',
        'has_time_limit',
        'passing_score',
        'attempts_allowed',
        'shuffle_questions',
        'show_results_immediately',
        'allow_retake',
        'show_correct_answers',
        'require_all_questions',
        'is_published',
        'published_at',
        'subject_id',
        'total_points'
    ];

    protected $dates = ['published_at'];

    public function questions()
    {
        return $this->belongsToMany(
            Question::class,
            'quiz_question',
            'quiz_id',
            'question_id'
        )
            ->withPivot('order', 'points')
            ->orderBy('quiz_question.order');
    }

    public function questionList()
    {
        return $this->hasMany(QuizQuestion::class, 'quiz_id', 'id')
            ->with('question')
            ->orderBy('section_order')
            ->orderBy('order');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function classworks()
    {
        return $this->hasMany(Classwork::class, 'quiz_id', 'id');
    }
}
