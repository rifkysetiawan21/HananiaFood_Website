<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Admin extends Model
{
    protected $table = 'admin';

    protected $primaryKey = 'id_pengguna';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'id_pengguna',
        'kode_admin'
    ];

    public function pengguna()
    {
        return $this->belongsTo(
            Pengguna::class,
            'id_pengguna',
            'id_pengguna'
        );
    }
    public function laporanPenjualan()
    {
        return $this->hasMany(
            LaporanPenjualan::class,
            'id_admin',
            'id_pengguna'
        );
    }
}