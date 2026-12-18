<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class Pengguna extends Authenticatable
{
    use HasApiTokens;
    protected $table = 'pengguna';

    protected $primaryKey = 'id_pengguna';

    const CREATED_AT = 'dibuat_pada';
    const UPDATED_AT = 'diubah_pada';

    protected $fillable = [
        'nama',
        'username',
        'password_hash',
        'no_telp',
        'role',
        'aktif'
    ];

    protected $hidden = [
        'password_hash'
    ];

    protected $casts = [
        'aktif' => 'boolean'
    ];

    public function getAuthPasswordName()
    {
        return 'password_hash';
    }
    public function pelanggan()
    {
        return $this->hasOne(
            Pelanggan::class,
            'id_pengguna',
            'id_pengguna'
        );
    }

    public function admin()
    {
        return $this->hasOne(
            Admin::class,
            'id_pengguna',
            'id_pengguna'
        );
    }

    public function kurir()
    {
        return $this->hasOne(
            Kurir::class,
            'id_pengguna',
            'id_pengguna'
        );
    }
    public function notifikasi()
    {
        return $this->hasMany(
            NotifikasiInApp::class,
            'id_pengguna',
            'id_pengguna'
        );
    }
}