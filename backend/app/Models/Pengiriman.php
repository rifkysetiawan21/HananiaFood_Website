<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pengiriman extends Model
{
    protected $table = 'pengiriman';

    protected $primaryKey = 'id_pengiriman';

    public $timestamps = false;

    protected $fillable = [
        'id_pesanan',
        'id_kurir',
        'jadwal_kirim',
        'estimasi_tiba',
        'catatan_kirim',
        'tanggal_terima',
        'bukti_antar_path',
        'catatan_serah_terima',
        'tgl_unggah_bukti',
        'tgl_verifikasi_antar',
        'status_bukti_antar',
        'alasan_tolak_bukti',
        'catatan_antar',
        'status_kirim'
    ];

    public function pesanan()
    {
        return $this->belongsTo(
            Pesanan::class,
            'id_pesanan',
            'id_pesanan'
        );
    }

    public function kurir()
    {
        return $this->belongsTo(
            Kurir::class,
            'id_kurir',
            'id_pengguna'
        );
    }
}