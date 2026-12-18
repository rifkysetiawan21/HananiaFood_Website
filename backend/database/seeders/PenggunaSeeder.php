<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class PenggunaSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            DB::table('pengguna')->insert([
                [
                    'id_pengguna' => 1,
                    'nama' => 'Admin Hanania',
                    'username' => 'admin',
                    'password_hash' => Hash::driver('bcrypt')->make('123'),
                    'no_telp' => '081234567890',
                    'role' => 'admin',
                    'aktif' => true
                ],
                [
                    'id_pengguna' => 2,
                    'nama' => 'Budi Santoso',
                    'username' => 'budi',
                    'password_hash' => Hash::driver('bcrypt')->make('123'),
                    'no_telp' => '081298765432',
                    'role' => 'pelanggan',
                    'aktif' => true
                ],
                [
                    'id_pengguna' => 3,
                    'nama' => 'Rudi Kurir',
                    'username' => 'kurir',
                    'password_hash' => Hash::driver('bcrypt')->make('123'),
                    'no_telp' => '081345678901',
                    'role' => 'kurir',
                    'aktif' => true
                ]
            ]);

            DB::table('admin')->insert([
                'id_pengguna' => 1,
                'kode_admin' => 'ADM-001'
            ]);

            DB::table('pelanggan')->insert([
                'id_pengguna' => 2,
                'alamat' => 'Jl. Ahmad Yani 10, Surabaya',
                'setuju_data_pribadi' => true
            ]);

            DB::table('kurir')->insert([
                'id_pengguna' => 3,
                'kendaraan' => 'Motor',
                'tersedia' => true
            ]);

            DB::table('keranjang')->insert([
                'id_keranjang' => 1,
                'id_pelanggan' => 2
            ]);
        });
    }
}