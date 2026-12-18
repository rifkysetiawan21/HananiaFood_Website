<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pesanan', function (Blueprint $table) {
            $table->increments('id_pesanan');
            $table->string('no_invoice', 30)->unique('uq_pesanan_invoice');
            $table->unsignedInteger('id_pelanggan');
            $table->enum('cara_serah', ['Antar', 'Ambil'])->default('Antar');
            $table->string('no_telp_penerima', 20)->default('');
            $table->text('alamat_kirim')->nullable();
            $table->date('tgl_butuh');
            $table->time('jam_butuh');
            $table->string('catatan_pesanan', 255)->nullable();
            $table->dateTime('tanggal_pesan')->useCurrent();
            $table->decimal('total_harga', 14, 2);
            $table->boolean('stok_dikurangi')->default(true);
            $table->boolean('stok_dikembalikan')->default(false);

            $table->enum('status', [
                'Menunggu Pembayaran',
                'Menunggu Verifikasi',
                'Diterima',
                'Diproses',
                'Siap Dikirim',
                'Siap Diambil',
                'Dikirim',
                'Terkirim',
                'Selesai',
                'Dibatalkan'
            ])->default('Menunggu Pembayaran');

            $table->string('catatan_batal', 255)->nullable();
            $table->dateTime('tgl_batal')->nullable();
            $table->enum('dibatalkan_oleh', ['pelanggan', 'admin'])->nullable();
            $table->dateTime('tgl_selesai')->nullable();
            $table->enum('dikonfirmasi_oleh', ['pelanggan', 'admin'])->nullable();
            $table->boolean('dilihat_pelanggan')->default(false);
            $table->boolean('dilihat_admin')->default(false);

            $table->index(
                ['id_pelanggan', 'tanggal_pesan'],
                'idx_pesanan_pelanggan_tgl'
            );

            $table->index(
                ['status', 'tgl_selesai'],
                'idx_pesanan_status_tgl'
            );

            $table->foreign('id_pelanggan', 'fk_pesanan_pelanggan')
                ->references('id_pengguna')
                ->on('pelanggan')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pesanan');
    }
};