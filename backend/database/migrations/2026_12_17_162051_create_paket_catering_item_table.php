<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('paket_catering_item', function (Blueprint $table) {
            $table->unsignedInteger('id_paket');
            $table->unsignedInteger('id_menu_satuan');
            $table->integer('jumlah_komponen')->default(1);

            $table->primary(['id_paket', 'id_menu_satuan']);

            $table->foreign('id_paket', 'fk_pci_paket')
                ->references('id_menu')
                ->on('paket_catering')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();

            $table->foreign('id_menu_satuan', 'fk_pci_satuan')
                ->references('id_menu')
                ->on('menu_satuan')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paket_catering_item');
    }
};