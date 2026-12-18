<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_satuan', function (Blueprint $table) {
            $table->unsignedInteger('id_menu')->primary();
            $table->string('satuan', 30)->default('box');
            $table->integer('stok')->default(0);

            $table->foreign('id_menu', 'fk_menu_satuan_menu')
                ->references('id_menu')
                ->on('menu')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu_satuan');
    }
};