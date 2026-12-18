<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Menu;
use Illuminate\Http\Request;
use App\Models\KategoriMenu;
use App\Models\MenuSatuan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use App\Models\PaketCatering;
use Illuminate\Validation\Rule;

class MenuController extends Controller
{
    public function index(Request $request)
    {
        $query = Menu::with([
            'kategori',
            'menuSatuan',
            'paketCatering.komponen.menu'
        ]);

        // Pencarian menu
        if ($request->filled('q')) {
            $query->where('nama', 'like', '%' . $request->q . '%');
        }

        // Filter kategori
        if ($request->filled('kategori')) {
            $query->whereHas('kategori', function ($q) use ($request) {
                $q->where('nama_kategori', $request->kategori);
            });
        }

        /** @var \Illuminate\Database\Eloquent\Collection<int, Menu> $hasil */
        $hasil = $query->get();

        $menus = $hasil->map(function (Menu $menu) {
            return $this->formatMenu($menu);
        });

        // Filter ketersediaan
        if ($request->boolean('tersedia')) {
            $menus = $menus->where('tersediaEfektif', true)->values();
        }

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => [
                'menu' => $menus
            ]
        ]);
    }
    public function store(Request $request)
    {
        if ($request->kategori === 'Paket') {
            return $this->storePaket($request);
        }
        $validator = Validator::make($request->all(), [
            'nama' => 'required|string|max:100|unique:menu,nama',
            'kategori' => 'required|exists:kategori_menu,nama_kategori|not_in:Paket',
            'harga' => 'required|numeric|min:0|max:9999999999.99',
            'deskripsi' => 'nullable|string|max:255',
            'satuan' => 'required|string|max:30',
            'stok' => 'required|integer|min:0',
            'foto' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'tersedia' => 'required|boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }

        $kategori = KategoriMenu::where(
            'nama_kategori',
            $request->kategori
        )->firstOrFail();

        $menu = DB::transaction(function () use ($request, $kategori) {

            $menu = Menu::create([
                'id_kategori' => $kategori->id_kategori,
                'jenis_menu' => 'satuan',
                'nama' => $request->nama,
                'deskripsi' => $request->deskripsi ?? '',
                'harga_dasar' => $request->harga,
                'foto_path' => $request->file('foto')?->store('menu', 'public'),
                'tersedia' => $request->boolean('tersedia')
            ]);

            MenuSatuan::create([
                'id_menu' => $menu->id_menu,
                'satuan' => $request->satuan,
                'stok' => $request->stok
            ]);

            return $menu;
        });

        $menu->load(['kategori', 'menuSatuan', 'paketCatering.komponen.menu']);

        return response()->json([
            'ok' => true,
            'message' => 'Menu berhasil ditambahkan',
            'data' => [
                'menu' => $this->formatMenu($menu)
            ]
        ], 201);
    }

    private function storePaket(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'nama' => 'required|string|max:100|unique:menu,nama',
            'deskripsi' => 'nullable|string|max:255',
            'foto' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'tersedia' => 'required|boolean',
            'isi' => 'required|array|min:1',
            'isi.*.menuId' => 'required|integer|distinct|exists:menu_satuan,id_menu',
            'isi.*.jumlah' => 'required|integer|min:1',
            'diskon' => 'required|numeric|min:0|max:100',
            'minimalPorsi' => 'required|integer|min:1'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }

        $kategori = KategoriMenu::where(
            'nama_kategori',
            'Paket'
        )->firstOrFail();

        $menu = DB::transaction(function () use ($request, $kategori) {

            $komponenIds = array_column($request->isi, 'menuId');
            $komponenMap = Menu::whereIn('id_menu', $komponenIds)
                ->get()
                ->keyBy('id_menu');

            $totalHarga = 0;
            $attachData = [];

            foreach ($request->isi as $item) {
                $komponen = $komponenMap->get($item['menuId']);
                $totalHarga += $komponen->harga_dasar * $item['jumlah'];
                $attachData[$item['menuId']] = [
                    'jumlah_komponen' => $item['jumlah']
                ];
            }

            $hargaPaket = round(
                $totalHarga * (1 - $request->diskon / 100),
                2
            );

            $menu = Menu::create([
                'id_kategori' => $kategori->id_kategori,
                'jenis_menu' => 'paket',
                'nama' => $request->nama,
                'deskripsi' => $request->deskripsi ?? '',
                'harga_dasar' => $hargaPaket,
                'foto_path' => $request->file('foto')?->store('menu', 'public'),
                'tersedia' => $request->boolean('tersedia')
            ]);

            $paket = PaketCatering::create([
                'id_menu' => $menu->id_menu,
                'diskon_persen' => $request->diskon,
                'minimal_porsi' => $request->minimalPorsi
            ]);

            $paket->komponen()->attach($attachData);

            return $menu;
        });

        $menu->load(['kategori', 'menuSatuan', 'paketCatering.komponen.menu']);

        return response()->json([
            'ok' => true,
            'message' => 'Paket berhasil ditambahkan',
            'data' => [
                'menu' => $this->formatMenu($menu)
            ]
        ], 201);
    }
    public function update(Request $request, $id)
    {
        $menu = Menu::find($id);

        if (!$menu) {
            return response()->json([
                'ok' => false,
                'message' => 'Menu tidak ditemukan'
            ], 404);
        }
        if ($menu->jenis_menu === 'paket') {
            return $this->updatePaket($request, $menu);
        }
        $validator = Validator::make($request->all(), [
            'nama' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('menu', 'nama')->ignore($menu->id_menu, 'id_menu')
            ],
            'kategori' => 'sometimes|required|exists:kategori_menu,nama_kategori|not_in:Paket',
            'harga' => 'sometimes|required|numeric|min:0|max:9999999999.99',
            'deskripsi' => 'nullable|string|max:255',
            'satuan' => 'sometimes|required|string|max:30',
            'stok' => 'sometimes|required|integer|min:0',
            'foto' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'tersedia' => 'sometimes|required|boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }


        DB::transaction(function () use ($request, $menu) {

            if ($request->has('kategori')) {
                $kategori = KategoriMenu::where(
                    'nama_kategori',
                    $request->kategori
                )->firstOrFail();

                $menu->id_kategori = $kategori->id_kategori;
            }

            if ($request->has('nama')) {
                $menu->nama = $request->nama;
            }

            if ($request->has('deskripsi')) {
                $menu->deskripsi = $request->deskripsi ?? '';
            }

            if ($request->has('harga')) {
                $menu->harga_dasar = $request->harga;
            }

            if ($request->has('tersedia')) {
                $menu->tersedia = $request->boolean('tersedia');
            }

            if ($request->hasFile('foto')) {
                $menu->foto_path = $request->file('foto')->store('menu', 'public');
            }

            $menu->save();

            $dataSatuan = $request->only(['satuan', 'stok']);
            if (!empty($dataSatuan)) {
                $menu->menuSatuan()->update($dataSatuan);
            }
        });

        $menu->refresh()->load(['kategori', 'menuSatuan', 'paketCatering.komponen.menu']);

        return response()->json([
            'ok' => true,
            'message' => 'Menu berhasil diperbarui',
            'data' => [
                'menu' => $this->formatMenu($menu)
            ]
        ], 200);
    }
    private function updatePaket(Request $request, Menu $menu)
    {
        $validator = Validator::make($request->all(), [
            'nama' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('menu', 'nama')
                    ->ignore($menu->id_menu, 'id_menu')
            ],
            'kategori' => 'sometimes|required|in:Paket',
            'deskripsi' => 'nullable|string|max:255',
            'foto' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'tersedia' => 'sometimes|required|boolean',
            'isi' => 'sometimes|required|array|min:1',
            'isi.*.menuId' => 'required|integer|distinct|exists:menu_satuan,id_menu',
            'isi.*.jumlah' => 'required|integer|min:1',
            'diskon' => 'sometimes|required|numeric|min:0|max:100',
            'minimalPorsi' => 'sometimes|required|integer|min:1'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }

        DB::transaction(function () use ($request, $menu) {

            $paket = $menu->paketCatering;

            if ($request->has('nama')) {
                $menu->nama = $request->nama;
            }

            if ($request->has('deskripsi')) {
                $menu->deskripsi = $request->deskripsi ?? '';
            }

            if ($request->has('tersedia')) {
                $menu->tersedia = $request->boolean('tersedia');
            }

            if ($request->has('diskon')) {
                $paket->diskon_persen = $request->diskon;
            }

            if ($request->has('minimalPorsi')) {
                $paket->minimal_porsi = $request->minimalPorsi;
            }

            $paket->save();

            if ($request->has('isi')) {
                $komponen = [];

                foreach ($request->isi as $item) {
                    $komponen[$item['menuId']] = [
                        'jumlah_komponen' => $item['jumlah']
                    ];
                }

                $paket->komponen()->sync($komponen);
            }

            // Menghitung ulang harga paket
            $totalHarga = 0;

            foreach ($paket->komponen()->with('menu')->get() as $item) {
                $totalHarga += $item->menu->harga_dasar
                    * $item->pivot->jumlah_komponen;
            }

            $menu->setAttribute('harga_dasar', round(
                $totalHarga * (1 - $paket->diskon_persen / 100),
                2
            ));

            if ($request->hasFile('foto')) {
                $menu->foto_path = $request->file('foto')->store('menu', 'public');
            }

            $menu->save();
        });

        $menu->refresh()->load(['kategori', 'menuSatuan', 'paketCatering.komponen.menu']);

        return response()->json([
            'ok' => true,
            'message' => 'Paket berhasil diperbarui',
            'data' => [
                'menu' => $this->formatMenu($menu)
            ]
        ], 200);
    }

    public function destroy($id)
    {
        $menu = Menu::find($id);

        if (!$menu) {
            return response()->json([
                'ok' => false,
                'message' => 'Menu tidak ditemukan'
            ], 404);
        }

        // Memeriksa apakah menu masih digunakan dalam paket
        $digunakanDalamPaket = DB::table('paket_catering_item')
            ->where('id_menu_satuan', $menu->id_menu)
            ->exists();

        if ($digunakanDalamPaket) {
            return response()->json([
                'ok' => false,
                'message' => 'Menu masih digunakan dalam paket catering'
            ], 409);
        }

        $menu->delete();

        return response()->json([
            'ok' => true,
            'message' => 'Menu berhasil dihapus',
            'data' => (object) []
        ], 200);
    }

    private function formatMenu(Menu $menu)
    {
        $data = [
            'id' => $menu->id_menu,
            'nama' => $menu->nama,
            'kategori' => $menu->kategori->nama_kategori,
            'deskripsi' => $menu->deskripsi,
            'harga' => (float) $menu->harga_dasar,
            'foto' => $menu->foto_path
                ? (str_starts_with($menu->foto_path, 'menu/')
                    ? '/storage/' . $menu->foto_path
                    : 'img/menu/' . $menu->foto_path)
                : null,
            'tersedia' => $menu->tersedia
        ];

        // Menu satuan
        if ($menu->jenis_menu === 'satuan') {
            $stok = $menu->menuSatuan->stok ?? 0;

            $data['satuan'] = $menu->menuSatuan->satuan ?? 'box';
            $data['stok'] = $stok;
            $data['hargaTampil'] = (float) $menu->harga_dasar;
            $data['tersediaEfektif'] = $menu->tersedia && $stok > 0;

            return $data;
        }

        // Menu paket catering
        $paket = $menu->paketCatering;
        $totalHarga = 0;
        $tersediaEfektif = $menu->tersedia
            && $paket !== null
            && $paket->komponen->isNotEmpty();

        $isi = [];

        foreach ($paket?->komponen ?? [] as $komponen) {
            $jumlah = $komponen->pivot->jumlah_komponen;

            $totalHarga += $komponen->menu->harga_dasar * $jumlah;

            if (
                !$komponen->menu->tersedia ||
                $komponen->stok < $jumlah * $paket->minimal_porsi
            ) {
                $tersediaEfektif = false;
            }

            $isi[] = [
                'menuId' => $komponen->id_menu,
                'jumlah' => $jumlah
            ];
        }

        $diskon = (float) ($paket->diskon_persen ?? 0);

        $data['isi'] = $isi;
        $data['diskon'] = $diskon;
        $data['minimalPorsi'] = $paket->minimal_porsi ?? 1;
        $data['hargaTampil'] = round(
            $totalHarga * (1 - $diskon / 100),
            2
        );
        $data['tersediaEfektif'] = $tersediaEfektif;

        return $data;
    }
}