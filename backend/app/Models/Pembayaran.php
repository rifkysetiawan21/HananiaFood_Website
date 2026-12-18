<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pembayaran extends Model
{
    protected $table = 'pembayaran';

    protected $primaryKey = 'id_pembayaran';

    public $timestamps = false;

    protected $fillable = [
        'id_pesanan',
        'metode',
        'nominal',
        'bukti_path',
        'nama_pengirim',
        'catatan_pengirim',
        'tgl_unggah_bukti',
        'tanggal_bayar',
        'status',
        'catatan_admin',
        'tgl_verifikasi',
        'tgl_tolak',
        'nama_bank',
        'no_rekening',
        'atas_nama',
        'kode_qr',
        'nama_merchant',
        'id_admin_verifikator'
    ];

    protected $casts = [
        'nominal' => 'decimal:2',
        'tgl_unggah_bukti' => 'datetime',
        'tanggal_bayar' => 'datetime',
        'tgl_verifikasi' => 'datetime',
        'tgl_tolak' => 'datetime'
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
            'id_admin_verifikator',
            'id_pengguna'
        );
    }
}