<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LaporanPenjualan extends Model
{
    protected $table = 'laporan_penjualan';

    protected $primaryKey = 'id_laporan';

    public $timestamps = false;

    protected $fillable = [
        'id_admin',
        'periode',
        'periode_mulai',
        'periode_selesai',
        'jumlah_pesanan',
        'total_penjualan',
        'dibuat_pada'
    ];

    protected $casts = [
        'periode_mulai' => 'date',
        'periode_selesai' => 'date',
        'total_penjualan' => 'decimal:2',
        'dibuat_pada' => 'datetime'
    ];

    public function admin()
    {
        return $this->belongsTo(
            Admin::class,
            'id_admin',
            'id_pengguna'
        );
    }
}