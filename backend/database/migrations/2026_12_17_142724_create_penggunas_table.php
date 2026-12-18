<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pengguna', function (Blueprint $table) {
            $table->increments('id_pengguna');
            $table->string('nama', 100);
            $table->string('username', 50)->unique();
            $table->string('password_hash', 255);
            $table->string('no_telp', 20)->default('');
            $table->enum('role', ['admin', 'pelanggan', 'kurir']);
            $table->boolean('aktif')->default(true);
            $table->dateTime('dibuat_pada')->useCurrent();
            $table->dateTime('diubah_pada')->useCurrent()->useCurrentOnUpdate();

            $table->index(['role', 'aktif']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pengguna');
    }
};