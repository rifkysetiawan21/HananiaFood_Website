<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Kurir extends Model
{
    protected $table = 'kurir';

    protected $primaryKey = 'id_pengguna';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'id_pengguna',
        'kendaraan',
        'tersedia'
    ];

    public function pengguna()
    {
        return $this->belongsTo(
            Pengguna::class,
            'id_pengguna',
            'id_pengguna'
        );
    }
    public function pengiriman()
    {
        return $this->hasMany(
            Pengiriman::class,
            'id_kurir',
            'id_pengguna'
        );
    }
}