<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Activity extends Model
{
    use HasFactory;

    protected $table = 'activities';
    protected $guarded = [];

    protected $casts = [
        'meta'       => 'array',
        'visible_to' => 'array',
    ];

    public function student()
    {
        return $this->belongsTo('App\Models\Students', 'student_id');
    }

    public function user()
    {
        return $this->belongsTo('App\Models\User', 'user_id');
    }

    public function classroom()
    {
        return $this->belongsTo('App\Models\Classroom', 'class_id', 'id');
    }

    /**
     * Visibility scope — keep only rows the given role/user may see.
     * visible_to examples: ["all"], ["faculty"], ["student"], ["student:14"]
     */
    public function scopeVisibleTo($query, ?string $role, $userKey = null)
    {
        return $query->where(function ($q) use ($role, $userKey) {
            $q->whereNull('visible_to')
                ->orWhereJsonContains('visible_to', 'all');

            if ($role) {
                $q->orWhereJsonContains('visible_to', $role);
            }
            if ($userKey) {
                $q->orWhereJsonContains('visible_to', $userKey);
            }
        });
    }
}
