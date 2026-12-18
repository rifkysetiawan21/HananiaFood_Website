<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notifikasi_in_app', function (Blueprint $table) {
            $table->increments('id_notifikasi');
            $table->unsignedInteger('id_pengguna');
            $table->string('judul', 120)->default('Pembaruan');
            $table->string('pesan', 255);
            $table->string('tautan', 120)->nullable();

            $table->enum('kategori', [
                'info',
                'pesanan',
                'bayar',
                'sukses',
                'peringatan'
            ])->default('info');

            $table->boolean('dibaca')->default(false);
            $table->dateTime('dibuat_pada')->useCurrent();

            $table->index(
                ['id_pengguna', 'dibaca'],
                'idx_notif_pengguna_dibaca'
            );

            $table->foreign('id_pengguna', 'fk_notif_pengguna')
                ->references('id_pengguna')
                ->on('pengguna')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifikasi_in_app');
    }
};