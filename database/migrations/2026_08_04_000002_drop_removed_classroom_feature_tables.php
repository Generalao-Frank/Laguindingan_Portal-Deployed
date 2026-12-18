<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

/**
 * Drops the storage behind the classroom features that were removed:
 * Broadcast (announcements + their comments/replies/likes), Class Materials
 * (presentations) and Grouping.
 *
 * All nine tables were empty when this was written. Dropped children-first so
 * the foreign keys unwind cleanly; there is no down() worth writing — the
 * original create migrations are still in this folder if the feature ever
 * comes back.
 */
return new class extends Migration
{
    /** Children before parents. */
    private array $tables = [
        'announcement_attachments',
        'announcement_views',
        'replies',
        'comments',
        'likes',
        'announcements',
        'grouping_members',
        'groupings',
        'presentations',
    ];

    public function up(): void
    {
        Schema::disableForeignKeyConstraints();

        foreach ($this->tables as $table) {
            Schema::dropIfExists($table);
        }

        Schema::enableForeignKeyConstraints();
    }

    public function down(): void
    {
        // Irreversible on purpose: re-run the original create migrations for
        // announcements / presentations / groupings to bring these back.
    }
};
