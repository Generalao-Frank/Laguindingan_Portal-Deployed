<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class QuizQuestion extends Model
{
    use HasFactory;

    protected $table = 'quiz_question';

    protected $fillable = [
        'quiz_id',
        'question_id',
        'section_id',
        'section_title',
        'section_instructions',
        'section_order',
        'order',
        'points'
    ];

    public function quiz()
    {
        return $this->belongsTo(Quiz::class);
    }

    public function question()
    {
        return $this->belongsTo('App\Models\Question', 'question_id', 'id');
    }

    public function questionList()
    {
        return $this->hasMany('App\Models\Question', 'id', 'question_id');
    }
    

    
}
