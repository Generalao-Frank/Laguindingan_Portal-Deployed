<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Classwork extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $table = 'classwork';

    /**
     * The three DepEd class-record components. The keys are what the `type`
     * column stores; the labels are what teachers see on the class record.
     */
    public const TYPES = [
        'written-work'         => 'Written Works',
        'performance-task'     => 'Performance Tasks',
        'quarterly-assessment' => 'Quarterly Assessment',
    ];

    /** The three grading periods, keyed by the `quarter` column value. */
    public const QUARTERS = [
        'first'  => '1st Quarter',
        'second' => '2nd Quarter',
        'third'  => '3rd Quarter',
    ];

    /** Which class-record weight a given classwork type is scored against. */
    public const TYPE_WEIGHT_KEY = [
        'written-work'         => 'ww',
        'performance-task'     => 'pt',
        'quarterly-assessment' => 'qa',
    ];

    public static function getTypes(): array
    {
        return array_keys(self::TYPES);
    }

    public static function getQuarters(): array
    {
        return array_keys(self::QUARTERS);
    }


     public function scores()
    {
        return $this->hasMany('App\Models\ClassworkScores', 'classwork_id','id');
    }

    
    public function links()
    {
        return $this->hasMany('App\Models\Links', 'classwork_id','id');
    }
    
    public function attachment()
    {
        return $this->hasMany('App\Models\Attachment', 'classwork_id','id');
    }

    public function classroom()
    {
        return $this->belongsTo('App\Models\Classroom', 'class_id','id');
    }

    public function topic()
    {
        return $this->belongsTo('App\Models\Topics', 'topic_id','id');
    }

     public function quiz()
    {
        return $this->belongsTo('App\Models\Quiz', 'quiz_id','id');
    }


}
