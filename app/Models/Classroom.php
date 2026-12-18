<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Classroom extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $table = 'classroom';

    public function section()
    {
        return $this->belongsTo(Section::class, 'section_id', 'id');
    }


    public function faculty()
    {
        return $this->belongsTo('App\Models\Faculty');
    }


    public function sy()
    {
        return $this->belongsTo('App\Models\Schoolyear');
    }


    public function students()
    {
        return $this->hasMany('App\Models\ClassroomStudent', 'class_id', 'id');
    }

     public function user()
    {
        return $this->belongsTo('App\Models\User');
    }
    

    public function topics()
    {
        return $this->hasMany('App\Models\Topics', 'class_id', 'id');
    }

    public function classworks()
    {
        return $this->hasMany('App\Models\Classwork', 'class_id', 'id');
    }

    public function publishedClassworks()
    {
        return $this->hasMany('App\Models\Classwork', 'class_id', 'id')
            ->where('published', 1);
    }

    public function subject()
    {
        return $this->belongsTo('App\Models\Subjects');
    }

    /**
     * DepEd class-record weights in effect for this classroom.
     *
     * A teacher may override the split per class; anything left null falls back
     * to the learning area's default (40/40/20 if the subject is missing too).
     *
     * @return array{ww:int, pt:int, qa:int}
     */
    public function weights(): array
    {
        $subject = $this->subject?->weights() ?? ['ww' => 40, 'pt' => 40, 'qa' => 20];

        return [
            'ww' => (int) ($this->ww_weight ?? $subject['ww']),
            'pt' => (int) ($this->pt_weight ?? $subject['pt']),
            'qa' => (int) ($this->qa_weight ?? $subject['qa']),
        ];
    }
}
