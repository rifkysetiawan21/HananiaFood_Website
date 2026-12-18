<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ProduksiController extends Controller
{
    // Mulai produksi pesanan yang sudah dibayar dan diterima admin.
    public function mulai(Request $request, int $id)
    {
        $this->cekAdmin($request);
        $data = $this->validasi($request, false);

        DB::transaction(function () use ($request, $id, $data) {
            $pesanan = $this->ambilPesanan($id);

            if ($pesanan->status !== 'Diterima') {
                $this->gagal('Produksi hanya dapat dimulai dari status Diterima', 409);
            }

            $this->simpan($request, $pesanan, $data, 'Sedang diproses');
        }, 3);

        return $this->hasilPesanan($request, $id, 'Produksi dimulai');
    }

    // Selesai memasak dan mengemas pesanan.
    public function selesaiMasak(Request $request, int $id)
    {
        $this->cekAdmin($request);

        $validator = Validator::make($request->all(), [
            'catatan' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            $this->gagal($validator->errors()->first());
        }

        $data = $validator->validated();

        DB::transaction(function () use ($request, $id, $data) {
            $pesanan = $this->ambilPesanan($id);

            if ($pesanan->status !== 'Diproses') {
                $this->gagal('Pesanan harus berstatus Diproses terlebih dahulu', 409);
            }

            $this->simpan($request, $pesanan, $data, 'Selesai dikemas');
        }, 3);

        return $this->hasilPesanan($request, $id, 'Produksi selesai');
    }

    // Menyimpan perubahan jadwal dan status produksi dari admin.
    public function simpanStatus(Request $request, int $id)
    {
        $this->cekAdmin($request);
        $data = $this->validasi($request, true);

        DB::transaction(function () use ($request, $id, $data) {
            $pesanan = $this->ambilPesanan($id);
            $status = $data['status'];

            $statusDiizinkan = match ($pesanan->status) {
                'Diterima' => [
                    'Belum dijadwalkan',
                    'Dijadwalkan',
                    'Sedang diproses',
                ],
                'Diproses' => [
                    'Sedang diproses',
                    'Selesai dikemas',
                ],
                'Siap Dikirim', 'Siap Diambil' => [
                    'Selesai dikemas',
                ],
                default => [],
            };

            if (!in_array($status, $statusDiizinkan, true)) {
                $this->gagal('Perubahan status produksi tidak diizinkan', 409);
            }

            $this->simpan($request, $pesanan, $data, $status);
        }, 3);

        return $this->hasilPesanan($request, $id, 'Status produksi disimpan');
    }

    // Menyimpan produksi dan memperbarui pesanan dalam transaksi yang sama.
    private function simpan(
        Request $request,
        $pesanan,
        array $data,
        string $status
    ): void {
        $id = (int) $pesanan->id_pesanan;

        $produksi = DB::table('produksi')
            ->where('id_pesanan', $id)
            ->lockForUpdate()
            ->first();

        $jadwal = array_key_exists('jadwal', $data)
            ? $data['jadwal']
            : ($produksi->jadwal_produksi ?? null);

        $jamMulai = array_key_exists('jamMulai', $data)
            ? $data['jamMulai']
            : ($produksi->jam_mulai ?? null);

        $estimasi = array_key_exists('estimasiSelesai', $data)
            ? $data['estimasiSelesai']
            : ($produksi->estimasi_selesai ?? null);

        $catatan = $data['catatan'] ?? $produksi->catatan_hasil ?? null;

        if ($status !== 'Belum dijadwalkan' && !$jadwal) {
            $jadwal = $pesanan->tgl_butuh;
        }

        if ($jadwal && $jadwal > $pesanan->tgl_butuh) {
            $this->gagal('Jadwal produksi melewati tanggal pesanan dibutuhkan');
        }

        if (
            $jamMulai && $estimasi &&
            substr($estimasi, 0, 5) < substr($jamMulai, 0, 5)
        ) {
            $this->gagal('Estimasi selesai tidak boleh sebelum jam mulai');
        }

        $waktu = now('Asia/Jakarta')->format('Y-m-d H:i:s');
        $tglMulai = $produksi->tgl_mulai ?? null;
        $tglSelesai = $produksi->tgl_selesai ?? null;
        $statusPesanan = $pesanan->status;

        if ($status === 'Sedang diproses') {
            $statusPesanan = 'Diproses';
            $tglMulai = $tglMulai ?: $waktu;
            $tglSelesai = null;
        } elseif ($status === 'Selesai dikemas') {
            $statusPesanan = $pesanan->cara_serah === 'Ambil'
                ? 'Siap Diambil'
                : 'Siap Dikirim';

            $tglMulai = $tglMulai ?: $waktu;
            $tglSelesai = $tglSelesai ?: $waktu;
        } else {
            $statusPesanan = 'Diterima';
            $tglMulai = null;
            $tglSelesai = null;
        }

        DB::table('produksi')->updateOrInsert(
            ['id_pesanan' => $id],
            [
                'jadwal_produksi' => $jadwal,
                'jam_mulai' => $jamMulai,
                'estimasi_selesai' => $estimasi,
                'status_produksi' => $status,
                'catatan_hasil' => $catatan,
                'tgl_mulai' => $tglMulai,
                'tgl_selesai' => $tglSelesai,
                'id_admin' => $request->user()->id_pengguna,
            ]
        );

        // Notifikasi hanya ketika status pesanan benar-benar berubah.
        if ($statusPesanan !== $pesanan->status) {
            DB::table('pesanan')->where('id_pesanan', $id)->update([
                'status' => $statusPesanan,
                'dilihat_pelanggan' => false,
            ]);

            if ($statusPesanan === 'Diproses') {
                $this->notifikasi(
                    (int) $pesanan->id_pelanggan,
                    'Pesanan mulai diproses',
                    'Dapur mulai menyiapkan pesanan ' . $pesanan->no_invoice . '.',
                    'pesanan'
                );
            } elseif ($statusPesanan === 'Siap Diambil') {
                $this->notifikasi(
                    (int) $pesanan->id_pelanggan,
                    'Pesanan siap diambil',
                    'Pesanan ' . $pesanan->no_invoice . ' siap diambil di Hanania Food.',
                    'sukses'
                );
            } elseif ($statusPesanan === 'Siap Dikirim') {
                $this->notifikasi(
                    (int) $pesanan->id_pelanggan,
                    'Pesanan siap dikirim',
                    'Pesanan ' . $pesanan->no_invoice . ' selesai dikemas dan menunggu kurir.',
                    'sukses'
                );
            }
        }
    }

    private function ambilPesanan(int $id)
    {
        $pesanan = DB::table('pesanan')
            ->where('id_pesanan', $id)
            ->lockForUpdate()
            ->first();

        if (!$pesanan) {
            $this->gagal('Pesanan tidak ditemukan', 404);
        }

        return $pesanan;
    }

    private function validasi(Request $request, bool $wajibStatus): array
    {
        $aturan = [
            'jadwal' => 'nullable|date_format:Y-m-d',
            'jamMulai' => 'nullable|date_format:H:i',
            'estimasiSelesai' => 'nullable|date_format:H:i',
            'catatan' => 'nullable|string|max:255',
        ];

        if ($wajibStatus) {
            $aturan['status'] = 'required|in:Belum dijadwalkan,Dijadwalkan,Sedang diproses,Selesai dikemas';
        }

        $validator = Validator::make($request->all(), $aturan);

        if ($validator->fails()) {
            throw new HttpResponseException(response()->json([
                'ok' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422));
        }

        return $validator->validated();
    }

    private function cekAdmin(Request $request): void
    {
        if ($request->user()->role !== 'admin') {
            $this->gagal('Hanya admin yang dapat mengatur produksi', 403);
        }
    }

    private function notifikasi(
        int $idPengguna,
        string $judul,
        string $pesan,
        string $kategori
    ): void {
        DB::table('notifikasi_in_app')->insert([
            'id_pengguna' => $idPengguna,
            'judul' => $judul,
            'pesan' => $pesan,
            'tautan' => 'pesanan.html',
            'kategori' => $kategori,
            'dibaca' => false,
        ]);
    }

    private function hasilPesanan(Request $request, int $id, string $pesan)
    {
        $response = app(PesananController::class)->show($request, $id);
        $hasil = $response->getData(true);
        $hasil['message'] = $pesan;

        return response()->json($hasil, $response->getStatusCode());
    }

    private function gagal(string $pesan, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'ok' => false,
            'message' => $pesan,
        ], $status));
    }
}
