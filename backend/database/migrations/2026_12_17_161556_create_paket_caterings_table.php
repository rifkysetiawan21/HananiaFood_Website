<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('paket_catering', function (Blueprint $table) {
            $table->unsignedInteger('id_menu')->primary();
            $table->decimal('diskon_persen', 5, 2)->default(0);
            $table->integer('minimal_porsi')->default(1);

            $table->foreign('id_menu', 'fk_paket_menu')
                ->references('id_menu')
                ->on('menu')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paket_catering');
    }
};