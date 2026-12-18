<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PelangganController;
use App\Http\Controllers\Api\MenuController;
use App\Http\Controllers\Api\KategoriController;
use App\Http\Controllers\Api\KeranjangController;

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
