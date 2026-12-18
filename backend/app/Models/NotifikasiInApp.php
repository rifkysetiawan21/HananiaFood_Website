<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NotifikasiInApp extends Model
{
    protected $table = 'notifikasi_in_app';

    protected $primaryKey = 'id_notifikasi';

    public $timestamps = false;

    protected $fillable = [
        'id_pengguna',
        'judul',
        'pesan',
        'tautan',
        'kategori',
        'dibaca',
        'dibuat_pada'
    ];

    protected $casts = [
        'dibaca' => 'boolean',
        'dibuat_pada' => 'datetime'
    ];

    public function pengguna()
    {
        return $this->belongsTo(
            Pengguna::class,
            'id_pengguna',
            'id_pengguna'
        );
    }
}