<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Settings extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $table = 'settings';

    public function sy() {
        return $this->belongsTo('App\Models\Schoolyear','sy_id');
    }

}
