<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detail_keranjang', function (Blueprint $table) {
            $table->increments('id_detail_keranjang');
            $table->unsignedInteger('id_keranjang');
            $table->unsignedInteger('id_menu');
            $table->integer('jumlah')->default(1);

            $table->unique(
                ['id_keranjang', 'id_menu'],
                'uq_keranjang_menu'
            );

            $table->foreign('id_keranjang', 'fk_dk_keranjang')
                ->references('id_keranjang')
                ->on('keranjang')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();

            $table->foreign('id_menu', 'fk_dk_menu')
                ->references('id_menu')
                ->on('menu')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_keranjang');
    }
};