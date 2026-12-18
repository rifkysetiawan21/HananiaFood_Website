<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu', function (Blueprint $table) {
            $table->increments('id_menu');
            $table->unsignedInteger('id_kategori');
            $table->enum('jenis_menu', ['satuan', 'paket'])->default('satuan');
            $table->string('nama', 100)->unique('uq_menu_nama');
            $table->string('deskripsi', 255)->default('');
            $table->decimal('harga_dasar', 12, 2)->default(0);
            $table->string('foto_path', 255)->nullable();
            $table->boolean('tersedia')->default(true);
            $table->dateTime('dibuat_pada')->useCurrent();
            $table->dateTime('diubah_pada')->useCurrent()->useCurrentOnUpdate();

            $table->index(
                ['id_kategori', 'tersedia'],
                'idx_menu_kategori_tersedia'
            );

            $table->foreign('id_kategori', 'fk_menu_kategori')
                ->references('id_kategori')
                ->on('kategori_menu')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu');
    }
};