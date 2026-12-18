<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GradeSheetToken extends Model
{
    protected $guarded = [];

    protected $casts = [
        'expires_at' => 'datetime',
    ];

    public function classroom()
    {
        return $this->belongsTo(Classroom::class, 'class_id');
    }

    public function isExpired(): bool
    {
        return $this->expires_at->isPast();
    }
}
