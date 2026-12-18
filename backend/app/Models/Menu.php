<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Menu extends Model
{
    protected $table = 'menu';

    protected $primaryKey = 'id_menu';

    const CREATED_AT = 'dibuat_pada';
    const UPDATED_AT = 'diubah_pada';

    protected $fillable = [
        'id_kategori',
        'jenis_menu',
        'nama',
        'deskripsi',
        'harga_dasar',
        'foto_path',
        'tersedia'
    ];

    protected $casts = [
        'harga_dasar' => 'decimal:2',
        'tersedia' => 'boolean'
    ];

    public function kategori()
    {
        return $this->belongsTo(
            KategoriMenu::class,
            'id_kategori',
            'id_kategori'
        );
    }
    public function menuSatuan()
    {
        return $this->hasOne(
            MenuSatuan::class,
            'id_menu',
            'id_menu'
        );
    }
    public function paketCatering()
    {
        return $this->hasOne(PaketCatering::class, 'id_menu', 'id_menu');
    }
}