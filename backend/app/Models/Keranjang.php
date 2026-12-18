<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Keranjang extends Model
{
    protected $table = 'keranjang';

    protected $primaryKey = 'id_keranjang';

    const CREATED_AT = null;
    const UPDATED_AT = 'diubah_pada';

    protected $fillable = [
        'id_pelanggan'
    ];

    public function pelanggan()
    {
        return $this->belongsTo(
            Pelanggan::class,
            'id_pelanggan',
            'id_pengguna'
        );
    }

    public function detailKeranjang()
    {
        return $this->hasMany(
            DetailKeranjang::class,
            'id_keranjang',
            'id_keranjang'
        );
    }
}