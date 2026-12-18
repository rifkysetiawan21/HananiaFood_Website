<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KategoriMenu;

class KategoriController extends Controller
{
    public function index()
    {
        $kategori = KategoriMenu::orderBy('id_kategori')
            ->pluck('nama_kategori');

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => [
                'kategori' => $kategori
            ]
        ]);
    }
}