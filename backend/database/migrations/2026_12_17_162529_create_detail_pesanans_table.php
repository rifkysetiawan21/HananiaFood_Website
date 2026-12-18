<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detail_pesanan', function (Blueprint $table) {
            $table->increments('id_detail_pesanan');
            $table->unsignedInteger('id_pesanan');
            $table->unsignedInteger('id_menu')->nullable();
            $table->string('nama_menu_snapshot', 100);
            $table->string('kategori_snapshot', 50)->nullable();
            $table->string('satuan_snapshot', 30)->default('porsi');
            $table->integer('jumlah');
            $table->decimal('harga_satuan', 12, 2);

            $table->index('id_pesanan', 'idx_dp_pesanan');

            $table->foreign('id_pesanan', 'fk_dp_pesanan')
                ->references('id_pesanan')
                ->on('pesanan')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();

            $table->foreign('id_menu', 'fk_dp_menu')
                ->references('id_menu')
                ->on('menu')
                ->nullOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_pesanan');
    }
};