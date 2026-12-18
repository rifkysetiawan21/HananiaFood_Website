<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pembayaran', function (Blueprint $table) {
            $table->increments('id_pembayaran');
            $table->unsignedInteger('id_pesanan');

            $table->enum('metode', [
                'Transfer BCA',
                'Transfer Bank',
                'QRIS'
            ])->default('Transfer BCA');

            $table->decimal('nominal', 14, 2);
            $table->string('bukti_path', 255)->nullable();
            $table->string('nama_pengirim', 100)->nullable();
            $table->string('catatan_pengirim', 255)->nullable();
            $table->dateTime('tgl_unggah_bukti')->nullable();
            $table->dateTime('tanggal_bayar')->nullable();

            $table->enum('status', [
                'Menunggu Pembayaran',
                'Menunggu Verifikasi',
                'Diterima',
                'Ditolak'
            ])->default('Menunggu Pembayaran');

            $table->string('catatan_admin', 255)->nullable()
                ->comment('Menyimpan alasanTolakBayar saat pembayaran ditolak');

            $table->dateTime('tgl_verifikasi')->nullable();
            $table->dateTime('tgl_tolak')->nullable();
            $table->string('nama_bank', 60)->nullable();
            $table->string('no_rekening', 50)->nullable();
            $table->string('atas_nama', 100)->nullable();
            $table->string('kode_qr', 255)->nullable();
            $table->string('nama_merchant', 100)->nullable();
            $table->unsignedInteger('id_admin_verifikator')->nullable();

            $table->index('id_pesanan', 'idx_pembayaran_pesanan');
            $table->index('status', 'idx_pembayaran_status');

            $table->foreign('id_pesanan', 'fk_pembayaran_pesanan')
                ->references('id_pesanan')
                ->on('pesanan')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();

            $table->foreign('id_admin_verifikator', 'fk_pembayaran_admin')
                ->references('id_pengguna')
                ->on('admin')
                ->nullOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pembayaran');
    }
};