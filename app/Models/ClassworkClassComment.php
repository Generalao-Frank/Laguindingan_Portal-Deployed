<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClassworkClassComment extends Model
{
    use HasFactory;

    protected $fillable = [
        'classwork_id',
        'user_id',
        'teacher_id',
        'sender_type', // 'student' or 'teacher'
        'content',
        'read_at'
    ];

    protected $casts = [
        'read_at' => 'datetime',
    ];

    protected $table = 'class_comments';

    /**
     * Get the classwork that owns the comment.
     */
    public function classwork()
    {
        return $this->belongsTo(Classwork::class);
    }

    /**
     * Get the student user who created the comment (if sender is student).
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Get the teacher who created the comment (if sender is teacher).
     */
   
}