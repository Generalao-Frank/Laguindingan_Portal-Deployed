<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Attendance extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $table = 'attendance';

    public function student()
    {
        return $this->belongsTo('App\Models\Students');
    }
    
}
