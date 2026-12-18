<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('laporan_penjualan', function (Blueprint $table) {
            $table->increments('id_laporan');
            $table->unsignedInteger('id_admin');

            $table->enum('periode', [
                'harian',
                'mingguan',
                'bulanan',
                'kustom'
            ]);

            $table->date('periode_mulai');
            $table->date('periode_selesai');
            $table->integer('jumlah_pesanan')->default(0);
            $table->decimal('total_penjualan', 14, 2)->default(0);
            $table->dateTime('dibuat_pada')->useCurrent();

            $table->foreign('id_admin', 'fk_laporan_admin')
                ->references('id_pengguna')
                ->on('admin')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('laporan_penjualan');
    }
};