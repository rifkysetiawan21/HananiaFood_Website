<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('keranjang', function (Blueprint $table) {
            $table->increments('id_keranjang');
            $table->unsignedInteger('id_pelanggan')->unique('uq_keranjang_pelanggan');
            $table->dateTime('diubah_pada')->useCurrent()->useCurrentOnUpdate();

            $table->foreign('id_pelanggan', 'fk_keranjang_pelanggan')
                ->references('id_pengguna')
                ->on('pelanggan')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('keranjang');
    }
};