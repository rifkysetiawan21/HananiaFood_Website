<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Produksi extends Model
{
    protected $table = 'produksi';

    protected $primaryKey = 'id_produksi';

    public $timestamps = false;

    protected $fillable = [
        'id_pesanan',
        'jadwal_produksi',
        'jam_mulai',
        'estimasi_selesai',
        'status_produksi',
        'catatan_hasil',
        'tgl_mulai',
        'tgl_selesai',
        'id_admin'
    ];

    public function pesanan()
    {
        return $this->belongsTo(
            Pesanan::class,
            'id_pesanan',
            'id_pesanan'
        );
    }

    public function admin()
    {
        return $this->belongsTo(
            Admin::class,
            'id_admin',
            'id_pengguna'
        );
    }
}