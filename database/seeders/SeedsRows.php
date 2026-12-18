<?php

namespace Database\Seeders;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Small helpers shared by the demo-data seeders.
 *
 * Everything goes through the query builder (no models) so the seeders keep
 * working whatever the model classes are called, and every insert is an
 * "upsert" on a natural key — running `db:seed` twice never duplicates rows.
 */
trait SeedsRows
{
    /**
     * Insert the row if no row matches $keys, otherwise update it. Returns its id.
     */
    protected function upsert(string $table, array $keys, array $values = []): int
    {
        if (DB::table($table)->where($keys)->exists()) {
            DB::table($table)->where($keys)->update($values + ['updated_at' => now()]);
        } else {
            DB::table($table)->insert($keys + $values + ['created_at' => now(), 'updated_at' => now()]);
        }

        return (int) DB::table($table)->where($keys)->value('id');
    }

    /**
     * The first $count school days (Mon–Fri) of the current quarter, taken from
     * the `settings` table so seeded dates always fall inside the school year.
     *
     * @return Carbon[]
     */
    protected function schoolDays(int $count): array
    {
        $start = Carbon::parse(DB::table('settings')->value('start_date') ?? now()->toDateString());

        if ($start->isWeekend()) {
            $start = $start->copy()->next(Carbon::MONDAY);
        }

        $days = [];
        for ($i = 0; $i < $count; $i++) {
            $days[] = $start->copy()->addWeekdays($i);
        }

        return $days;
    }
}
