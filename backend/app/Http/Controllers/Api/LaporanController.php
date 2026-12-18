<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class LaporanController extends Controller
{
    private const TERVERIFIKASI = [
        'Diterima',
        'Diproses',
        'Siap Dikirim',
        'Siap Diambil',
        'Dikirim',
        'Terkirim',
        'Selesai',
    ];

    // Ringkasan dashboard admin.
    public function dashboard(Request $request)
    {
        $this->cekAdmin($request);

        $hari = (int) $request->query('hari', 7);

        if (!in_array($hari, [7, 14, 30], true)) {
            $hari = 7;
        }

        $semua = $this->pesanan($request);
        $terverifikasi = array_values(array_filter(
            $semua,
            fn($p) => in_array($p['status'], self::TERVERIFIKASI, true)
        ));
        $selesai = array_values(array_filter(
            $semua,
            fn($p) => $p['status'] === 'Selesai'
        ));

        $statPelanggan = DB::table('pengguna')
            ->where('role', 'pelanggan')
            ->selectRaw('COUNT(*) as total, COALESCE(SUM(CASE WHEN aktif = 1 THEN 1 ELSE 0 END), 0) as aktif')
            ->first();
        $pelanggan = (int) ($statPelanggan->total ?? 0);
        $pelangganAktif = (int) ($statPelanggan->aktif ?? 0);

        $jumlahStatus = fn(array $status) => count(array_filter(
            $semua,
            fn($p) => in_array($p['status'], $status, true)
        ));

        // Tren harian dalam waktu WIB.
        $tren = [];
        $hariIni = Carbon::today('Asia/Jakarta');
        $bulan = [
            'Jan',
            'Feb',
            'Mar',
            'Apr',
            'Mei',
            'Jun',
            'Jul',
            'Agu',
            'Sep',
            'Okt',
            'Nov',
            'Des'
        ];

        for ($i = $hari - 1; $i >= 0; $i--) {
            $tanggal = $hariIni->copy()->subDays($i);
            $key = $tanggal->format('Y-m-d');

            $tren[$key] = [
                'tanggal' => $key,
                'label' => $tanggal->day . ' ' . $bulan[$tanggal->month - 1],
                'total' => 0,
                'jumlahPesanan' => 0,
            ];
        }

        foreach ($terverifikasi as $p) {
            $key = $this->tanggalPesanan($p);

            if (isset($tren[$key])) {
                $tren[$key]['total'] += (float) $p['total'];
                $tren[$key]['jumlahPesanan']++;
            }
        }

        [$menu, $totalPorsi] = $this->rekapMenu($terverifikasi);

        usort($menu, fn($a, $b) => ($b['terjual'] <=> $a['terjual'])
            ?: ($b['pendapatan'] <=> $a['pendapatan']));

        $menuTerlaris = array_map(function ($m) use ($totalPorsi) {
            $m['persen'] = $this->persen($m['terjual'], $totalPorsi);
            return $m;
        }, array_slice($menu, 0, 6));

        $kelompok = [
            [
                'tunggu',
                'Menunggu Bayar / Verifikasi',
                '#e0b72e',
                ['Menunggu Pembayaran', 'Menunggu Verifikasi']
            ],
            ['olah', 'Diproses Dapur', '#e07a1f', ['Diterima', 'Diproses']],
            [
                'jalan',
                'Siap & Pengiriman',
                '#3f7fa6',
                ['Siap Dikirim', 'Siap Diambil', 'Dikirim', 'Terkirim']
            ],
            ['selesai', 'Selesai', '#486C2F', ['Selesai']],
            ['batal', 'Dibatalkan', '#b42318', ['Dibatalkan']],
        ];

        $distribusi = [];

        foreach ($kelompok as [$kunci, $label, $warna, $status]) {
            $jumlah = $jumlahStatus($status);
            $distribusi[] = [
                'kunci' => $kunci,
                'label' => $label,
                'warna' => $warna,
                'jumlah' => $jumlah,
                'persen' => $this->persen($jumlah, count($semua)),
            ];
        }

        $antreanProduksi = count(array_filter($semua, fn($p) =>
            in_array($p['status'], ['Diterima', 'Diproses', 'Siap Dikirim', 'Siap Diambil'], true)
            && empty($p['kurir'])));

        return $this->ok([
            'kpi' => [
                'totalPesanan' => count($semua),
                'menungguTindakan' => $jumlahStatus([
                    'Menunggu Verifikasi',
                    'Diterima',
                    'Diproses',
                    'Siap Dikirim',
                    'Siap Diambil',
                    'Terkirim',
                ]),
                'pendapatanTerverifikasi' => $this->total($terverifikasi),
                'pendapatanSelesai' => $this->total($selesai),
                'pelangganAktif' => $pelangganAktif,
                'pelangganMenunggu' => $pelanggan - $pelangganAktif,
            ],
            'antrean' => [
                'verifikasiBayar' => $jumlahStatus(['Menunggu Verifikasi']),
                'produksi' => $antreanProduksi,
                'pengiriman' => $jumlahStatus(['Siap Dikirim', 'Siap Diambil', 'Dikirim', 'Terkirim']),
                'aktivasiPelanggan' => $pelanggan - $pelangganAktif,
            ],
            'trenPendapatan' => array_values($tren),
            'menuTerlaris' => $menuTerlaris,
            'distribusiStatus' => $distribusi,
            'pesananTerbaru' => array_slice($semua, 0, 6),
        ]);
    }

    // Rekap penjualan hanya dari pesanan selesai.
    public function penjualan(Request $request)
    {
        $this->cekAdmin($request);
        $filter = $this->filter($request);

        $data = array_values(array_filter(
            $this->pesanan($request),
            fn($p) => $p['status'] === 'Selesai' && $this->sesuaiTanggal($p, $filter)
        ));

        return $this->ok([
            'daftarPesanan' => $data,
            'jumlahPesanan' => count($data),
            'totalPenjualan' => $this->total($data),
        ]);
    }

    // Ringkasan transaksi, metode pembayaran, dan menu terjual.
    public function ringkasan(Request $request)
    {
        $this->cekAdmin($request);
        $filter = $this->filter($request);
        $mode = $filter['status'] ?? 'terverifikasi';
        $metodeFilter = $filter['metode'] ?? '';

        $transaksi = array_values(array_filter(
            $this->pesanan($request),
            function ($p) use ($filter, $mode, $metodeFilter) {
                if ($mode === 'selesai' && $p['status'] !== 'Selesai') {
                    return false;
                }

                if (
                    $mode === 'terverifikasi' &&
                    !in_array($p['status'], self::TERVERIFIKASI, true)
                ) {
                    return false;
                }

                if (
                    $metodeFilter && $this->metodeNormal($p['metode'] ?? '') !==
                    $this->metodeNormal($metodeFilter)
                ) {
                    return false;
                }

                return $this->sesuaiTanggal($p, $filter);
            }
        ));

        usort($transaksi, fn($a, $b) => strcmp(
            $b['tglSelesai'] ?? $b['tanggal'],
            $a['tglSelesai'] ?? $a['tanggal']
        ));

        $total = $this->total($transaksi);
        $jumlah = count($transaksi);
        [$menu, $totalPorsi] = $this->rekapMenu($transaksi);

        $metode = [
            'Transfer BCA' => ['metode' => 'Transfer BCA', 'jumlahTransaksi' => 0, 'total' => 0],
            'QRIS' => ['metode' => 'QRIS', 'jumlahTransaksi' => 0, 'total' => 0],
        ];

        foreach ($transaksi as $p) {
            $key = $this->metodeNormal($p['metode'] ?? '');
            $metode[$key]['jumlahTransaksi']++;
            $metode[$key]['total'] += (float) $p['total'];
        }

        $rekapMetode = array_map(function ($m) use ($total) {
            $m['persen'] = $this->persen($m['total'], $total);
            return $m;
        }, array_values($metode));

        usort($menu, fn($a, $b) => ($b['pendapatan'] <=> $a['pendapatan'])
            ?: ($b['terjual'] <=> $a['terjual']));

        $rekapMenu = array_map(function ($m) use ($total) {
            $m['persen'] = $this->persen($m['pendapatan'], $total);
            return $m;
        }, $menu);

        return $this->ok([
            'kpi' => [
                'totalPendapatan' => $total,
                'jumlahPesanan' => $jumlah,
                'totalPorsi' => $totalPorsi,
                'rataRata' => $jumlah ? (int) round($total / $jumlah) : 0,
            ],
            'rekapMetode' => $rekapMetode,
            'rekapMenu' => $rekapMenu,
            'transaksi' => $transaksi,
        ]);
    }

    // Pakai bentuk data pesanan yang sama dengan fitur pesanan.
    // Request baru hanya membawa akun admin, tanpa filter laporan.
    private function pesanan(Request $request): array
    {
        return app(PesananController::class)->ambilDaftarPesanan($request->user());
    }

    private function rekapMenu(array $pesanan): array
    {
        $map = [];
        $jumlah = 0;

        foreach ($pesanan as $p) {
            foreach ($p['detail'] ?? [] as $d) {
                $nama = $d['nama'];
                $satuan = $d['satuan'] ?? 'porsi';
                $key = $nama . '|' . $satuan;
                $qty = (int) $d['jumlah'];

                $map[$key] ??= [
                    'nama' => $nama,
                    'satuan' => $satuan,
                    'terjual' => 0,
                    'pendapatan' => 0,
                ];

                $map[$key]['terjual'] += $qty;
                $map[$key]['pendapatan'] += $qty * (float) $d['harga'];
                $jumlah += $qty;
            }
        }

        return [array_values($map), $jumlah];
    }

    private function total(array $pesanan): float
    {
        return round(array_sum(array_column($pesanan, 'total')), 2);
    }

    private function persen($angka, $total): int
    {
        return $total > 0 ? (int) round($angka / $total * 100) : 0;
    }

    private function metodeNormal(string $metode): string
    {
        // Frontend mengelompokkan Transfer Bank bersama Transfer BCA.
        return $metode === 'QRIS' ? 'QRIS' : 'Transfer BCA';
    }

    private function tanggalPesanan(array $p): string
    {
        return Carbon::parse($p['tglSelesai'] ?? $p['tanggal'])
            ->setTimezone('Asia/Jakarta')->format('Y-m-d');
    }

    private function sesuaiTanggal(array $pesanan, array $filter): bool
    {
        $tanggal = $this->tanggalPesanan($pesanan);

        return (empty($filter['dari']) || $tanggal >= $filter['dari'])
            && (empty($filter['sampai']) || $tanggal <= $filter['sampai']);
    }

    private function filter(Request $request): array
    {
        $validator = Validator::make($request->query(), [
            'dari' => 'nullable|date_format:Y-m-d',
            'sampai' => 'nullable|date_format:Y-m-d',
            'status' => 'nullable|in:terverifikasi,selesai,semua',
            'metode' => 'nullable|in:Transfer BCA,Transfer Bank,QRIS',
        ]);

        if ($validator->fails()) {
            $this->gagal($validator->errors()->first());
        }

        $filter = $validator->validated();

        if (
            !empty($filter['dari']) && !empty($filter['sampai']) &&
            $filter['dari'] > $filter['sampai']
        ) {
            $this->gagal('Tanggal awal tidak boleh setelah tanggal akhir');
        }

        return $filter;
    }

    private function cekAdmin(Request $request): void
    {
        if ($request->user()->role !== 'admin') {
            $this->gagal('Hanya admin yang dapat mengakses laporan', 403);
        }
    }

    private function ok(array $data)
    {
        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => $data,
        ]);
    }

    private function gagal(string $pesan, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'ok' => false,
            'message' => $pesan,
        ], $status));
    }
}
