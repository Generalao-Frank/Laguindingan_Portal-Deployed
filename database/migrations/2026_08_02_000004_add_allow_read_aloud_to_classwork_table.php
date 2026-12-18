<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Per-quiz switch for text-to-speech read-aloud during an exam.
 *
 * Read-aloud is an accessibility accommodation — it matters for young readers,
 * for learners with dyslexia or low vision, and for anyone answering in a
 * second language. But spoken questions carry to whoever is nearby, so whether
 * it is allowed during a particular assessment is the teacher's call. Defaults
 * to on: the accommodation should be the norm, switching it off deliberate.
 *
 * Review and practice screens are unaffected — nothing is at stake there.
 */
class AddAllowReadAloudToClassworkTable extends Migration
{
    public function up()
    {
        Schema::table('classwork', function (Blueprint $table) {
            $table->boolean('allow_read_aloud')->default(true)->after('published');
        });
    }

    public function down()
    {
        Schema::table('classwork', function (Blueprint $table) {
            $table->dropColumn('allow_read_aloud');
        });
    }
}
