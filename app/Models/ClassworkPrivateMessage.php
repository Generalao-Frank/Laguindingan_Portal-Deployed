<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * One-to-one thread between a teacher and a learner about a single classwork —
 * the private note attached to a returned submission, separate from the public
 * class comments in ClassworkClassComment.
 */
class ClassworkPrivateMessage extends Model
{
    use HasFactory;

    protected $table = 'classwork_private_message';

    protected $guarded = [];

    protected $casts = [
        'is_read' => 'boolean',
        'read_at' => 'datetime',
    ];

    public function classwork()
    {
        return $this->belongsTo(Classwork::class, 'classwork_id');
    }

    public function student()
    {
        return $this->belongsTo(Students::class, 'student_id');
    }

    public function faculty()
    {
        return $this->belongsTo(Faculties::class, 'faculty_id');
    }

    public function sender()
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
