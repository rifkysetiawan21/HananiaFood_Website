<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PesananController extends Controller
{
    // Daftar pesanan berdasarkan akun yang sedang login.
    public function index(Request $request)
    {
        $daftar = $this->ambilDaftarPesanan($request->user(), $request->only(['status', 'q']));

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => $daftar,
        ]);
    }

    public function ambilDaftarPesanan($user, array $filter = []): array
    {
        $query = $this->queryPesananUntukUser($user);

        if (!empty($filter['status'])) {
            $query->where('p.status', $filter['status']);
        }

        if (!empty($filter['q'])) {
            $kata = '%' . trim((string) $filter['q']) . '%';

            $query->where(function ($q) use ($kata) {
                $q->where('p.no_invoice', 'like', $kata)
                    ->orWhere('u.nama', 'like', $kata)
                    ->orWhereExists(function ($detail) use ($kata) {
                        $detail->selectRaw('1')
                            ->from('detail_pesanan as d')
                            ->whereColumn('d.id_pesanan', 'p.id_pesanan')
                            ->where('d.nama_menu_snapshot', 'like', $kata);
                    });
            });
        }

        $rows = $query->orderByDesc('p.id_pesanan')->get();

        return $this->formatBanyakPesanan($rows);
    }

    // Detail satu pesanan; akses tetap dibatasi berdasarkan role.
    public function show(Request $request, int $id)
    {
        $pesanan = $this->queryPesanan($request)
            ->where('p.id_pesanan', $id)
            ->first();

        if (!$pesanan) {
            return response()->json([
                'ok' => false,
                'message' => 'Pesanan tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => $this->formatBanyakPesanan(collect([$pesanan]))[0],
        ]);
    }

    // Membuat pesanan dari keranjang pelanggan.
    public function checkout(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'pelanggan') {
            return response()->json([
                'ok' => false,
                'message' => 'Hanya pelanggan yang dapat checkout',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'serah' => 'required|in:Antar,Ambil',
            'tglButuh' => 'required|date_format:Y-m-d',
            'jamButuh' => 'required|date_format:H:i',
            'noTelp' => ['required', 'string', 'regex:/^[0-9+\-\s()]{8,20}$/'],
            'alamat' => 'nullable|required_if:serah,Antar|string|min:5|max:1000',
            'metode' => 'required|in:Transfer BCA,Transfer Bank,QRIS',
            'catatanPesanan' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        $tanggal = Carbon::parse($data['tglButuh'], 'Asia/Jakarta');

        if ($tanggal->lt(Carbon::tomorrow('Asia/Jakarta'))) {
            return $this->gagal('Tanggal pesanan minimal besok');
        }

        if ($tanggal->isSunday()) {
            return $this->gagal('Hari Minggu libur. Pilih Senin sampai Sabtu');
        }

        if ($data['jamButuh'] < '08:00' || $data['jamButuh'] > '17:00') {
            return $this->gagal('Jam pesanan harus antara 08:00 dan 17:00 WIB');
        }

        try {
            $id = DB::transaction(function () use ($user, $data) {
                $pelanggan = DB::table('pelanggan')
                    ->where('id_pengguna', $user->id_pengguna)
                    ->lockForUpdate()
                    ->first();

                if (!$pelanggan) {
                    $this->tolak('Profil pelanggan belum tersedia');
                }

                $keranjang = DB::table('keranjang')
                    ->where('id_pelanggan', $user->id_pengguna)
                    ->lockForUpdate()
                    ->first();

                if (!$keranjang) {
                    $this->tolak('Keranjang kosong');
                }

                $items = DB::table('detail_keranjang')
                    ->where('id_keranjang', $keranjang->id_keranjang)
                    ->orderBy('id_menu')
                    ->lockForUpdate()
                    ->get();

                if ($items->isEmpty()) {
                    $this->tolak('Keranjang kosong');
                }

                $kategoriMap = DB::table('kategori_menu')
                    ->pluck('nama_kategori', 'id_kategori');

                $detail = [];
                $totalSen = 0;

                foreach ($items as $item) {
                    $menu = DB::table('menu')
                        ->where('id_menu', $item->id_menu)
                        ->lockForUpdate()
                        ->first();

                    if (!$menu || !$menu->tersedia) {
                        $this->tolak('Ada menu yang sudah tidak tersedia');
                    }

                    $jumlah = (int) $item->jumlah;

                    if ($jumlah < 1) {
                        $this->tolak('Jumlah menu tidak valid');
                    }

                    $kategori = $kategoriMap[$menu->id_kategori] ?? '';

                    if ($menu->jenis_menu === 'paket') {
                        $paket = DB::table('paket_catering')
                            ->where('id_menu', $menu->id_menu)
                            ->lockForUpdate()
                            ->first();

                        if (!$paket || $jumlah < (int) $paket->minimal_porsi) {
                            $this->tolak('Jumlah ' . $menu->nama . ' belum memenuhi minimal porsi');
                        }

                        $komponen = DB::table('paket_catering_item')
                            ->where('id_paket', $menu->id_menu)
                            ->orderBy('id_menu_satuan')
                            ->lockForUpdate()
                            ->get();

                        if ($komponen->isEmpty()) {
                            $this->tolak('Isi paket ' . $menu->nama . ' belum tersedia');
                        }

                        $hargaSen = 0;

                        foreach ($komponen as $isi) {
                            $isiMenu = DB::table('menu')
                                ->where('id_menu', $isi->id_menu_satuan)
                                ->lockForUpdate()
                                ->first();

                            if (!$isiMenu || !$isiMenu->tersedia || $isi->jumlah_komponen < 1) {
                                $this->tolak('Isi paket ' . $menu->nama . ' tidak tersedia');
                            }

                            $hargaSen += (int) round((float) $isiMenu->harga_dasar * 100)
                                * (int) $isi->jumlah_komponen;
                        }

                        $hargaSen = (int) round($hargaSen * (1 - (float) $paket->diskon_persen / 100));
                        $satuan = 'porsi';
                    } else {
                        $menuSatuan = DB::table('menu_satuan')
                            ->where('id_menu', $menu->id_menu)
                            ->lockForUpdate()
                            ->first();

                        if (!$menuSatuan || $menuSatuan->stok < $jumlah) {
                            $this->tolak('Stok ' . $menu->nama . ' tidak mencukupi');
                        }

                        $hargaSen = (int) round((float) $menu->harga_dasar * 100);
                        $satuan = $menuSatuan->satuan;

                        // Stok menu satuan langsung dikurangi saat checkout.
                        DB::table('menu_satuan')
                            ->where('id_menu', $menu->id_menu)
                            ->decrement('stok', $jumlah);
                    }

                    if ($hargaSen < 0 || $hargaSen > 999999999999) {
                        $this->tolak('Harga menu tidak valid');
                    }

                    $totalSen += $hargaSen * $jumlah;

                    if ($totalSen > 99999999999999) {
                        $this->tolak('Total pesanan terlalu besar');
                    }

                    $detail[] = [
                        'id_menu' => $menu->id_menu,
                        'nama_menu_snapshot' => $menu->nama,
                        'kategori_snapshot' => $kategori,
                        'satuan_snapshot' => $satuan,
                        'jumlah' => $jumlah,
                        'harga_satuan' => $this->rupiah($hargaSen),
                    ];
                }

                $total = $this->rupiah($totalSen);
                $invoice = 'INV-' . Str::upper(Str::random(20));
                $alamat = $data['serah'] === 'Antar' ? $data['alamat'] : null;
                $sekarang = now('Asia/Jakarta')->format('Y-m-d H:i:s');

                $id = DB::table('pesanan')->insertGetId([
                    'no_invoice' => $invoice,
                    'id_pelanggan' => $user->id_pengguna,
                    'cara_serah' => $data['serah'],
                    'no_telp_penerima' => $data['noTelp'],
                    'alamat_kirim' => $alamat,
                    'tgl_butuh' => $data['tglButuh'],
                    'jam_butuh' => $data['jamButuh'],
                    'catatan_pesanan' => $data['catatanPesanan'] ?? null,
                    'tanggal_pesan' => $sekarang,
                    'total_harga' => $total,
                    'stok_dikurangi' => true,
                    'stok_dikembalikan' => false,
                    'status' => 'Menunggu Pembayaran',
                ]);

                $detailInsert = array_map(function ($baris) use ($id) {
                    $baris['id_pesanan'] = $id;
                    return $baris;
                }, $detail);
                DB::table('detail_pesanan')->insert($detailInsert);

                DB::table('pembayaran')->insert([
                    'id_pesanan' => $id,
                    'metode' => $data['metode'],
                    'nominal' => $total,
                    'status' => 'Menunggu Pembayaran',
                ]);

                // Isi profil yang masih kosong tanpa menimpa data sebelumnya.
                if (empty($user->no_telp)) {
                    DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)
                        ->update(['no_telp' => $data['noTelp']]);
                }

                if ($alamat && empty($pelanggan->alamat)) {
                    DB::table('pelanggan')->where('id_pengguna', $user->id_pengguna)
                        ->update(['alamat' => $alamat]);
                }

                // Beri notifikasi kepada semua admin aktif.
                $admins = DB::table('pengguna')
                    ->where('role', 'admin')
                    ->where('aktif', true)
                    ->pluck('id_pengguna');

                if ($admins->isNotEmpty()) {
                    $notifRows = $admins->map(fn($admin) => [
                        'id_pengguna' => $admin,
                        'judul' => 'Pesanan baru masuk',
                        'pesan' => $invoice . ' dari ' . $user->nama,
                        'tautan' => 'admin-pesanan.html',
                        'kategori' => 'pesanan',
                    ])->all();
                    DB::table('notifikasi_in_app')->insert($notifRows);
                }

                DB::table('detail_keranjang')
                    ->where('id_keranjang', $keranjang->id_keranjang)
                    ->delete();

                DB::table('keranjang')
                    ->where('id_keranjang', $keranjang->id_keranjang)
                    ->update(['diubah_pada' => $sekarang]);

                return $id;
            }, 3);
        } catch (ValidationException $e) {
            return $this->gagal($e->validator->errors()->first());
        }

        $pesanan = $this->queryPesanan($request)
            ->where('p.id_pesanan', $id)
            ->first();

        return response()->json([
            'ok' => true,
            'message' => 'Pesanan dibuat',
            'data' => $this->formatBanyakPesanan(collect([$pesanan]))[0],
        ], 201);
    }

    // Query dasar: pelanggan hanya miliknya, kurir hanya tugasnya, admin semua.
    private function queryPesanan(Request $request)
    {
        return $this->queryPesananUntukUser($request->user());
    }

    private function queryPesananUntukUser($user)
    {
        $query = DB::table('pesanan as p')
            ->join('pengguna as u', 'u.id_pengguna', '=', 'p.id_pelanggan')
            ->leftJoin('pengiriman as k', 'k.id_pesanan', '=', 'p.id_pesanan')
            ->leftJoin('pengguna as ku', 'ku.id_pengguna', '=', 'k.id_kurir')
            ->select(
                'p.*',
                'u.username as username_pelanggan',
                'u.nama as nama_pelanggan',
                'ku.nama as nama_kurir',
                'ku.username as username_kurir',
                'ku.no_telp as telp_kurir'
            );

        if ($user->role === 'pelanggan') {
            $query->where('p.id_pelanggan', $user->id_pengguna);
        } elseif ($user->role === 'kurir') {
            $query->where('k.id_kurir', $user->id_pengguna);
        } elseif ($user->role !== 'admin') {
            $query->whereRaw('1 = 0');
        }

        return $query;
    }

    private function formatBanyakPesanan(\Illuminate\Support\Collection $rows): array
    {
        if ($rows->isEmpty()) {
            return [];
        }

        $ids = $rows->pluck('id_pesanan')->all();

        $detailMap = DB::table('detail_pesanan')
            ->whereIn('id_pesanan', $ids)
            ->orderBy('id_detail_pesanan')
            ->get()
            ->groupBy('id_pesanan');

        $bayarMap = DB::table('pembayaran')
            ->whereIn('id_pesanan', $ids)
            ->orderByDesc('id_pembayaran')
            ->get()
            ->groupBy('id_pesanan');

        $produksiMap = DB::table('produksi')
            ->whereIn('id_pesanan', $ids)
            ->get()
            ->keyBy('id_pesanan');

        $kirimMap = DB::table('pengiriman')
            ->whereIn('id_pesanan', $ids)
            ->get()
            ->keyBy('id_pesanan');

        return $rows->map(fn($p) => $this->formatPesanan(
            $p,
            $detailMap->get($p->id_pesanan, collect()),
            $bayarMap->get($p->id_pesanan, collect()),
            $produksiMap->get($p->id_pesanan),
            $kirimMap->get($p->id_pesanan)
        ))->values()->all();
    }

    // Bentuk response disesuaikan dengan nama properti frontend.
    private function formatPesanan(
        $p,
        ?\Illuminate\Support\Collection $detailRows = null,
        ?\Illuminate\Support\Collection $riwayatBayar = null,
        $produksi = null,
        $kirim = null
    ): array {
        $detail = ($detailRows ?? collect())
            ->map(fn($d) => [
                'menuId' => $d->id_menu === null ? null : (int) $d->id_menu,
                'nama' => $d->nama_menu_snapshot,
                'kategori' => $d->kategori_snapshot,
                'satuan' => $d->satuan_snapshot,
                'jumlah' => (int) $d->jumlah,
                'harga' => (float) $d->harga_satuan,
            ])->values()->all();

        $riwayatBayar = $riwayatBayar ?? collect();
        $bayar = $riwayatBayar->first();

        return [
            'id' => (int) $p->id_pesanan,
            'noInvoice' => $p->no_invoice,
            'pelanggan' => $p->username_pelanggan,
            'namaPelanggan' => $p->nama_pelanggan,
            'noTelp' => $p->no_telp_penerima,
            'detail' => $detail,
            'alamat' => $p->alamat_kirim ?? '',
            'serah' => $p->cara_serah,
            'tglButuh' => $p->tgl_butuh,
            'jamButuh' => substr($p->jam_butuh, 0, 5),
            'tanggal' => $this->waktu($p->tanggal_pesan),
            'total' => (float) $p->total_harga,
            'metode' => $bayar->metode ?? '',
            'catatanPesanan' => $p->catatan_pesanan ?? '',
            'stokDikurangi' => (bool) $p->stok_dikurangi,
            'stokDikembalikan' => (bool) $p->stok_dikembalikan,
            'status' => $p->status,
            'bukti' => !empty($bayar->bukti_path) ? 'Bukti pembayaran' : '',
            'buktiData' => !empty($bayar->bukti_path)
                ? url('/api/pesanan/' . $p->id_pesanan . '/pembayaran/bukti')
                : '',
            'riwayatTolakBayar' => $riwayatBayar
                ->where('status', 'Ditolak')
                ->map(fn($b) => [
                    'alasan' => $b->catatan_admin,
                    'tanggal' => $this->waktu($b->tgl_tolak),
                ])->values()->all(),
            'namaPengirim' => $bayar->nama_pengirim ?? '',
            'catatanBayar' => $bayar->catatan_pengirim ?? '',
            'catatan' => $bayar->catatan_admin ?? '',
            'tglUnggahBukti' => $this->waktu($bayar->tgl_unggah_bukti ?? null),
            'tglVerifikasiBayar' => $this->waktu($bayar->tgl_verifikasi ?? null),
            'alasanTolakBayar' => ($bayar->status ?? '') === 'Ditolak' ? ($bayar->catatan_admin ?? '') : '',
            'tglTolakBayar' => $this->waktu($bayar->tgl_tolak ?? null),
            'riwayatPembayaran' => $riwayatBayar->map(fn($b) => [
                'id' => (int) $b->id_pembayaran,
                'metode' => $b->metode,
                'nominal' => (float) $b->nominal,
                'status' => $b->status,
                'catatan' => $b->catatan_admin,
                'tglUnggahBukti' => $this->waktu($b->tgl_unggah_bukti),
                'tglVerifikasiBayar' => $this->waktu($b->tgl_verifikasi),
                'tglTolakBayar' => $this->waktu($b->tgl_tolak),
            ])->all(),
            'produksi' => $produksi ? [
                'jadwal' => $produksi->jadwal_produksi ?? '',
                'jamMulai' => substr($produksi->jam_mulai ?? '', 0, 5),
                'estimasiSelesai' => substr($produksi->estimasi_selesai ?? '', 0, 5),
                'status' => $produksi->status_produksi,
                'catatan' => $produksi->catatan_hasil ?? '',
                'tglMulai' => $this->waktu($produksi->tgl_mulai),
                'tglSelesai' => $this->waktu($produksi->tgl_selesai),
            ] : null,
            'kurir' => $p->nama_kurir ?? '',
            'kurirUsername' => $p->username_kurir ?? '',
            'kurirTelp' => $p->telp_kurir ?? '',
            'jadwal' => $kirim->jadwal_kirim ?? '',
            'estimasiTiba' => substr($kirim->estimasi_tiba ?? '', 0, 5),
            'catatanKirim' => $kirim->catatan_kirim ?? '',
            'buktiAntar' => !empty($kirim->bukti_antar_path) ? 'Bukti pengiriman' : '',
            'buktiAntarData' => !empty($kirim->bukti_antar_path)
                ? url('/api/pesanan/' . $p->id_pesanan . '/pengiriman/bukti')
                : '',
            'catatanSerahTerima' => $kirim->catatan_serah_terima ?? '',
            'tglAntar' => $this->waktu($kirim->tgl_unggah_bukti ?? null),
            'statusBuktiAntar' => $kirim->status_bukti_antar ?? '',
            'catatanAntar' => $kirim->catatan_antar ?? '',
            'alasanTolakBuktiKirim' => $kirim->alasan_tolak_bukti ?? '',
            'tglVerifikasiAntar' => $this->waktu($kirim->tgl_verifikasi_antar ?? null),
            'catatanBatal' => $p->catatan_batal ?? '',
            'tglBatal' => $this->waktu($p->tgl_batal),
            'dibatalkanOleh' => $p->dibatalkan_oleh ?? '',
            'tglSelesai' => $this->waktu($p->tgl_selesai),
            'dikonfirmasiOleh' => $p->dikonfirmasi_oleh ?? '',
            'dilihatPelanggan' => (bool) $p->dilihat_pelanggan,
            'dilihatAdmin' => (bool) $p->dilihat_admin,
        ];
    }

    private function rupiah(int $sen): string
    {
        return intdiv($sen, 100) . '.' . str_pad((string) ($sen % 100), 2, '0', STR_PAD_LEFT);
    }

    private function waktu($nilai): ?string
    {
        return $nilai ? Carbon::parse($nilai, 'Asia/Jakarta')->toIso8601String() : null;
    }

    private function gagal(string $pesan)
    {
        return response()->json([
            'ok' => false,
            'message' => $pesan,
        ], 422);
    }

    private function tolak(string $pesan): never
    {
        throw ValidationException::withMessages(['keranjang' => $pesan]);
    }
}
