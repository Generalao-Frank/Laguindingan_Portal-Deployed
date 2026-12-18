<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Snapshot retention
    |--------------------------------------------------------------------------
    |
    | How many days exam proctoring stills are kept before proctor:purge-snapshots
    | deletes them. These are photographs of students, so this should reflect an
    | actual data-retention policy rather than being left to grow — long enough
    | to cover an academic-integrity appeal, and no longer.
    |
    */

    'snapshot_retention_days' => (int) env('PROCTOR_SNAPSHOT_RETENTION_DAYS', 30),

];
