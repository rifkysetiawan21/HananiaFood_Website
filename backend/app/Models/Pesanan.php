<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pesanan extends Model
{
    protected $table = 'pesanan';

    protected $primaryKey = 'id_pesanan';

    public $timestamps = false;

    protected $fillable = [
        'no_invoice',
        'id_pelanggan',
        'cara_serah',
        'no_telp_penerima',
        'alamat_kirim',
        'tgl_butuh',
        'jam_butuh',
        'catatan_pesanan',
        'tanggal_pesan',
        'total_harga',
        'stok_dikurangi',
        'stok_dikembalikan',
        'status',
        'catatan_batal',
        'tgl_batal',
        'dibatalkan_oleh',
        'tgl_selesai',
        'dikonfirmasi_oleh',
        'dilihat_pelanggan',
        'dilihat_admin'
    ];

    protected $casts = [
        'total_harga' => 'decimal:2',
        'stok_dikurangi' => 'boolean',
        'stok_dikembalikan' => 'boolean',
        'dilihat_pelanggan' => 'boolean',
        'dilihat_admin' => 'boolean',
        'tanggal_pesan' => 'datetime',
        'tgl_batal' => 'datetime',
        'tgl_selesai' => 'datetime'
    ];

    public function pelanggan()
    {
        return $this->belongsTo(
            Pelanggan::class,
            'id_pelanggan',
            'id_pengguna'
        );
    }

    public function detailPesanan()
    {
        return $this->hasMany(
            DetailPesanan::class,
            'id_pesanan',
            'id_pesanan'
        );
    }
    public function pembayaran()
    {
        return $this->hasMany(
            Pembayaran::class,
            'id_pesanan',
            'id_pesanan'
        );
    }
    public function produksi()
    {
        return $this->hasOne(
            Produksi::class,
            'id_pesanan',
            'id_pesanan'
        );
    }

    public function pengiriman()
    {
        return $this->hasOne(
            Pengiriman::class,
            'id_pesanan',
            'id_pesanan'
        );
    }
}