<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Keranjang;
use App\Models\DetailKeranjang;
use App\Models\Menu;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class KeranjangController extends Controller
{
    public function index(Request $request)
    {
        $pengguna = $request->user();

        if ($pengguna->role !== 'pelanggan') {
            return response()->json([
                'ok' => false,
                'message' => 'Akses ditolak'
            ], 403);
        }

        $keranjang = Keranjang::firstOrCreate([
            'id_pelanggan' => $pengguna->id_pengguna
        ]);

        return $this->buildKeranjangResponse($keranjang);
    }

    private function buildKeranjangResponse(Keranjang $keranjang)
    {
        $details = $keranjang->detailKeranjang()
            ->with([
                'menu.kategori',
                'menu.menuSatuan',
                'menu.paketCatering.komponen.menu'
            ])->get();

        $items = [];
        $total = 0;

        foreach ($details as $detail) {
            $menu = $detail->menu;

            $harga = (float) $menu->harga_dasar;
            $satuan = 'porsi';
            $stok = 0;
            $minimalPorsi = 1;
            $diskon = 0;
            $tersedia = $menu->tersedia;

            // Menu satuan
            if ($menu->jenis_menu === 'satuan') {
                $satuan = $menu->menuSatuan->satuan;
                $stok = $menu->menuSatuan->stok;
            }

            // Menu paket
            else {
                $paket = $menu->paketCatering;
                $minimalPorsi = $paket->minimal_porsi;
                $diskon = (float) $paket->diskon_persen;

                $hargaKomponen = 0;
                $stokPaket = [];

                foreach ($paket->komponen as $komponen) {
                    $jumlahKomponen =
                        $komponen->pivot->jumlah_komponen;

                    $hargaKomponen +=
                        $komponen->menu->harga_dasar
                        * $jumlahKomponen;

                    $stokPaket[] = (int) floor(
                        $komponen->stok / $jumlahKomponen
                    );

                    if (!$komponen->menu->tersedia) {
                        $tersedia = false;
                    }
                }

                $stok = empty($stokPaket)
                    ? 0
                    : min($stokPaket);

                $harga = round(
                    $hargaKomponen * (1 - $diskon / 100),
                    2
                );
            }

            $subtotal = round($harga * $detail->jumlah, 2);
            $itemTersedia = $tersedia
                && $stok >= $detail->jumlah
                && $stok >= $minimalPorsi;

            if ($itemTersedia) {
                $total += $subtotal;
            }

            $items[] = [
                'menuId' => $menu->id_menu,
                'nama' => $menu->nama,
                'kategori' => $menu->kategori->nama_kategori,
                'satuan' => $satuan,
                'stok' => $stok,
                'minimalPorsi' => $minimalPorsi,
                'diskon' => $diskon,
                'foto' => $menu->foto_path
                    ? (str_starts_with($menu->foto_path, 'menu/')
                        ? '/storage/' . $menu->foto_path
                        : 'img/menu/' . $menu->foto_path)
                    : null,
                'jumlah' => $detail->jumlah,
                'harga' => $harga,
                'subtotal' => $subtotal,
                'tersedia' => $itemTersedia
            ];
        }

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => [
                'items' => $items,
                'total' => round($total, 2)
            ]
        ], 200);
    }

    public function updateItem(Request $request)
    {
        $pengguna = $request->user();

        if ($pengguna->role !== 'pelanggan') {
            return response()->json([
                'ok' => false,
                'message' => 'Akses ditolak'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'menuId' => 'required|integer|exists:menu,id_menu',
            'jumlah' => 'required|integer|max:2147483647'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }

        $keranjang = Keranjang::firstOrCreate([
            'id_pelanggan' => $pengguna->id_pengguna
        ]);

        // Hapus item jika jumlah 0 atau negatif
        if ($request->jumlah <= 0) {
            DetailKeranjang::where(
                'id_keranjang',
                $keranjang->id_keranjang
            )->where(
                    'id_menu',
                    $request->menuId
                )->delete();

            return $this->buildKeranjangResponse($keranjang);
        }

        $menu = Menu::with(['menuSatuan', 'paketCatering.komponen.menu'])
            ->findOrFail($request->menuId);

        if (!$menu->tersedia) {
            return response()->json([
                'ok' => false,
                'message' => 'Menu tidak tersedia'
            ], 409);
        }

        // Memeriksa stok menu satuan
        if ($menu->jenis_menu === 'satuan') {
            if ($request->jumlah > $menu->menuSatuan->stok) {
                return response()->json([
                    'ok' => false,
                    'message' => 'Stok menu tidak mencukupi'
                ], 409);
            }
        }

        // Memeriksa stok komponen paket
        else {
            $paket = $menu->paketCatering;

            if (!$paket || $paket->komponen->isEmpty()) {
                return response()->json([
                    'ok' => false,
                    'message' => 'Paket tidak tersedia'
                ], 409);
            }

            foreach ($paket->komponen as $komponen) {
                $kebutuhan = $request->jumlah
                    * $komponen->pivot->jumlah_komponen;

                if (
                    !$komponen->menu->tersedia ||
                    $komponen->stok < $kebutuhan
                ) {
                    return response()->json([
                        'ok' => false,
                        'message' => 'Stok komponen paket tidak mencukupi'
                    ], 409);
                }
            }
        }

        // Menambah atau memperbarui item keranjang
        DetailKeranjang::updateOrCreate(
            [
                'id_keranjang' => $keranjang->id_keranjang,
                'id_menu' => $request->menuId
            ],
            [
                'jumlah' => $request->jumlah
            ]
        );

        return $this->buildKeranjangResponse($keranjang);
    }
}