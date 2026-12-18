<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudyMaterial extends Model
{
    use HasFactory;

    protected $fillable = [
        'class_id',
        'faculty_id',
        'title',
        'description',
        'file_path',
        'file_type',
        'file_name',
    ];

    // Relasyon sa Classroom
    public function classroom()
    {
        return $this->belongsTo(Classroom::class, 'class_id');
    }

    // Relasyon sa Faculty (Teacher)
    public function faculty()
    {
        return $this->belongsTo(Faculties::class, 'faculty_id');
    }
}