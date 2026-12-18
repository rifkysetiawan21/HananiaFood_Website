<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('produksi', function (Blueprint $table) {
            $table->increments('id_produksi');
            $table->unsignedInteger('id_pesanan')->unique('uq_produksi_pesanan');
            $table->date('jadwal_produksi')->nullable();
            $table->time('jam_mulai')->nullable();
            $table->time('estimasi_selesai')->nullable();

            $table->enum('status_produksi', [
                'Belum dijadwalkan',
                'Dijadwalkan',
                'Sedang diproses',
                'Selesai dikemas'
            ])->default('Belum dijadwalkan');

            $table->string('catatan_hasil', 255)->nullable();
            $table->dateTime('tgl_mulai')->nullable();
            $table->dateTime('tgl_selesai')->nullable();
            $table->unsignedInteger('id_admin')->nullable();

            $table->foreign('id_pesanan', 'fk_produksi_pesanan')
                ->references('id_pesanan')
                ->on('pesanan')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();

            $table->foreign('id_admin', 'fk_produksi_admin')
                ->references('id_pengguna')
                ->on('admin')
                ->nullOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('produksi');
    }
};