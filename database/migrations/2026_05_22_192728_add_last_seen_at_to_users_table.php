<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Adds a single `last_seen_at` column to users.
 *
 *  - Indexed so "online in the last N minutes" queries stay cheap as the
 *    table grows.
 *  - Nullable so existing rows don't need a value backfilled — a missing
 *    timestamp simply means "we've never recorded activity yet".
 */
class AddLastSeenAtToUsersTable extends Migration
{
    public function up()
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('last_seen_at')->nullable()->index();
        });
    }

    public function down()
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['last_seen_at']);
            $table->dropColumn('last_seen_at');
        });
    }
}
