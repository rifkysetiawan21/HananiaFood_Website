<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pelanggan extends Model
{
    protected $table = 'pelanggan';

    protected $primaryKey = 'id_pengguna';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'id_pengguna',
        'alamat',
        'setuju_data_pribadi'
    ];

    public function pengguna()
    {
        return $this->belongsTo(
            Pengguna::class,
            'id_pengguna',
            'id_pengguna'
        );
    }
    public function keranjang()
    {
        return $this->hasOne(
            Keranjang::class,
            'id_pelanggan',
            'id_pengguna'
        );
    }
    public function pesanan()
    {
        return $this->hasMany(
            Pesanan::class,
            'id_pelanggan',
            'id_pengguna'
        );
    }
}