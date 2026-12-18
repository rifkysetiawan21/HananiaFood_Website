<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DetailPesanan extends Model
{
    protected $table = 'detail_pesanan';

    protected $primaryKey = 'id_detail_pesanan';

    public $timestamps = false;

    protected $fillable = [
        'id_pesanan',
        'id_menu',
        'nama_menu_snapshot',
        'kategori_snapshot',
        'satuan_snapshot',
        'jumlah',
        'harga_satuan'
    ];

    protected $casts = [
        'harga_satuan' => 'decimal:2'
    ];

    public function pesanan()
    {
        return $this->belongsTo(
            Pesanan::class,
            'id_pesanan',
            'id_pesanan'
        );
    }

    public function menu()
    {
        return $this->belongsTo(
            Menu::class,
            'id_menu',
            'id_menu'
        );
    }
}