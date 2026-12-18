<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pengiriman', function (Blueprint $table) {
            $table->increments('id_pengiriman');
            $table->unsignedInteger('id_pesanan')->unique('uq_pengiriman_pesanan');
            $table->unsignedInteger('id_kurir')->nullable();
            $table->date('jadwal_kirim')->nullable();
            $table->time('estimasi_tiba')->nullable();
            $table->string('catatan_kirim', 255)->nullable();
            $table->dateTime('tanggal_terima')->nullable();
            $table->string('bukti_antar_path', 255)->nullable();
            $table->string('catatan_serah_terima', 255)->nullable();
            $table->dateTime('tgl_unggah_bukti')->nullable();
            $table->dateTime('tgl_verifikasi_antar')->nullable();

            $table->enum('status_bukti_antar', [
                '',
                'menunggu',
                'terverifikasi',
                'ditolak'
            ])->default('');

            $table->string('alasan_tolak_bukti', 255)->nullable();
            $table->string('catatan_antar', 255)->nullable();

            $table->enum('status_kirim', [
                'Menunggu Penugasan',
                'Siap Dikirim',
                'Dikirim',
                'Terkirim',
                'Selesai'
            ])->default('Menunggu Penugasan');

            $table->index(
                ['id_kurir', 'status_kirim'],
                'idx_pengiriman_kurir_status'
            );

            $table->foreign('id_pesanan', 'fk_pengiriman_pesanan')
                ->references('id_pesanan')
                ->on('pesanan')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();

            $table->foreign('id_kurir', 'fk_pengiriman_kurir')
                ->references('id_pengguna')
                ->on('kurir')
                ->nullOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pengiriman');
    }
};