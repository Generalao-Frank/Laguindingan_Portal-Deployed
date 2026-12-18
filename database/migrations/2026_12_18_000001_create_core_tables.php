<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Core / framework tables: users, password resets, Sanctum tokens, cache.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('image', 100)->nullable();
            $table->string('name', 100)->nullable();
            $table->string('email', 100)->unique();
            $table->enum('role', ['student', 'faculty', 'admin'])->default('student');
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password', 255);
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->rememberToken();
            $table->timestamps();
            $table->timestamp('last_seen_at')->nullable()->index(); // "online in last N minutes"
            $table->json('settings')->nullable();
        });

        Schema::create('password_resets', function (Blueprint $table) {
            $table->string('email')->index();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        // Mirrors Sanctum v4's own migration.
        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->id();
            $table->morphs('tokenable');
            $table->text('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
        });

        // Portable collation — MySQL 8's default makes dumps unimportable on MariaDB / MySQL 5.7.
        Schema::create('cache', function (Blueprint $table) {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('key')->primary();
            $table->mediumText('value');
            $table->integer('expiration');
        });

        Schema::create('cache_locks', function (Blueprint $table) {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('key')->primary();
            $table->string('owner');
            $table->integer('expiration');
        });

        DB::table('users')->insert([
            'name'       => 'Frank James Generalao',
            'email'      => 'admin@gmail.com',
            'role'       => 'admin',
            'password'   => bcrypt('123456'),
            'status'     => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('cache_locks');
        Schema::dropIfExists('cache');
        Schema::dropIfExists('personal_access_tokens');
        Schema::dropIfExists('password_resets');
        Schema::dropIfExists('users');
    }
};
