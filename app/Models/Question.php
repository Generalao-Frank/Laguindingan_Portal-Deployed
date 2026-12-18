<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Question extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'question',
        'type',
        'options',
        'correct_answer',
        'difficulty',
        'category',
        'explanation',
        'rubric',
        'user_id',
        'subject_id',
        'question_image',
        'points',
        'sy_id',
        'quarter',
    ];

    protected $casts = [
        'options' => 'array',
        'rubric'  => 'array',
    ];

    public function quizzes()
    {
        return $this->belongsToMany(Quiz::class)
            ->withPivot('order', 'points')
            ->withTimestamps();
    }

    public function quizz()
    {
        return $this->belongsTo(Quiz::class, 'quiz_id');
    }

    public function questionDetails()
    {
        return $this->belongsTo(Question::class, 'question_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}