<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PelangganController;
use App\Http\Controllers\Api\MenuController;
use App\Http\Controllers\Api\KategoriController;
use App\Http\Controllers\Api\KeranjangController;
use App\Http\Controllers\Api\PesananController;
use App\Http\Controllers\Api\StatusPesananController;
use App\Http\Controllers\Api\PembayaranController;
use App\Http\Controllers\Api\ProduksiController;
use App\Http\Controllers\Api\PengirimanController;
use App\Http\Controllers\Api\NotifikasiController;
use App\Http\Controllers\Api\LaporanController;

// 1. Autentikasi & Pelanggan (PIC 1: Walgi Renden)
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);

        Route::middleware('aktif')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::put('/profile', [AuthController::class, 'profile']);
            Route::put('/password', [AuthController::class, 'password']);
        });
    });
});

Route::middleware(['auth:sanctum', 'aktif', 'admin'])->group(function () {
    Route::get('/admin/pelanggan', [PelangganController::class, 'index']);
    Route::patch('/admin/pelanggan/{username}/status', [PelangganController::class, 'setAktif']);
    Route::post('/admin/pelanggan/{username}/reset-password', [PelangganController::class, 'resetPassword']);
});

// 2. Katalog Menu, Kategori, & Keranjang (PIC 2: Ilham Fadilah)
Route::get('/menu', [MenuController::class, 'index']);
Route::get('/kategori', [KategoriController::class, 'index']);

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'aktif', 'admin'])
    ->group(function () {
        Route::post('/menu', [MenuController::class, 'store']);
        Route::put('/menu/{id}', [MenuController::class, 'update']);
        Route::delete('/menu/{id}', [MenuController::class, 'destroy']);
    });

Route::prefix('keranjang')
    ->middleware(['auth:sanctum', 'aktif'])
    ->group(function () {
        Route::get('/', [KeranjangController::class, 'index']);
        Route::put('/items', [KeranjangController::class, 'updateItem']);
    });

// 3. Pesanan, Status Pesanan, & Pembayaran (PIC 3: Muhammad Rifky Setiawan)
Route::middleware(['auth:sanctum', 'aktif'])->group(function () {
    Route::get('/pesanan', [PesananController::class, 'index']);
    Route::post('/pesanan/checkout', [PesananController::class, 'checkout']);
    Route::get('/pesanan/{id}', [PesananController::class, 'show']);

    Route::post('/pesanan/{id}/batal', [StatusPesananController::class, 'batal']);
    Route::post('/pesanan/{id}/selesai', [StatusPesananController::class, 'selesai']);

    Route::patch('/pesanan/{id}/pembayaran/metode', [PembayaranController::class, 'ubahMetode']);
    Route::post('/pesanan/{id}/pembayaran/bukti', [PembayaranController::class, 'unggahBukti']);
    Route::get('/pesanan/{id}/pembayaran/bukti', [PembayaranController::class, 'lihatBukti']);
});

Route::middleware(['auth:sanctum', 'aktif', 'admin'])->group(function () {
    Route::post('/admin/pesanan/{id}/pembayaran/verifikasi', [PembayaranController::class, 'verifikasi']);
});

// 4. Produksi Dapur, Pengiriman, & Kurir (PIC 4: Faroq Dzaky)
Route::middleware(['auth:sanctum', 'aktif', 'admin'])->group(function () {
    Route::post('/admin/pesanan/{id}/produksi/mulai', [ProduksiController::class, 'mulai']);
    Route::post('/admin/pesanan/{id}/produksi/selesai', [ProduksiController::class, 'selesaiMasak']);
    Route::put('/admin/pesanan/{id}/produksi', [ProduksiController::class, 'simpanStatus']);

    Route::get('/admin/kurir', [PengirimanController::class, 'daftarKurir']);
    Route::put('/admin/pesanan/{id}/pengiriman', [PengirimanController::class, 'tetapkanKurir']);
    Route::post('/admin/pesanan/{id}/pengiriman/verifikasi', [PengirimanController::class, 'verifikasiAntar']);
});

Route::middleware(['auth:sanctum', 'aktif'])->group(function () {
    Route::patch('/kurir/pesanan/{id}/estimasi', [PengirimanController::class, 'ubahEstimasi']);
    Route::post('/kurir/pesanan/{id}/bukti-antar', [PengirimanController::class, 'unggahBuktiAntar']);
    Route::get('/pesanan/{id}/pengiriman/bukti', [PengirimanController::class, 'lihatBuktiAntar']);
});

// 5. Notifikasi, Dashboard, & Laporan Penjualan (PIC 5: Satria Ari Permana)
Route::middleware(['auth:sanctum', 'aktif'])->group(function () {
    Route::get('/notifikasi', [NotifikasiController::class, 'index']);
    Route::patch('/notifikasi/{id}/baca', [NotifikasiController::class, 'baca']);
    Route::patch('/notifikasi/baca-semua', [NotifikasiController::class, 'bacaSemua']);
});

Route::middleware(['auth:sanctum', 'aktif', 'admin'])->group(function () {
    Route::post('/notifikasi', [NotifikasiController::class, 'tambah']);
    Route::get('/admin/dashboard', [LaporanController::class, 'dashboard']);
    Route::get('/admin/laporan/penjualan', [LaporanController::class, 'penjualan']);
    Route::get('/admin/laporan/ringkasan', [LaporanController::class, 'ringkasan']);
});
