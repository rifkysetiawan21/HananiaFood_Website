<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class StatusPesananController extends Controller
{
    // Pembatalan oleh pelanggan pemilik pesanan atau admin.
    public function batal(Request $request, int $id)
    {
        $user = $request->user();
        $this->cekRole($request);

        $validator = Validator::make($request->all(), [
            'alasan' => 'required|string|min:3|max:255',
        ]);

        if ($validator->fails()) {
            $this->gagal($validator->errors()->first());
        }

        $alasan = trim($validator->validated()['alasan']);

        if (mb_strlen($alasan) < 3) {
            $this->gagal('Alasan pembatalan minimal 3 karakter');
        }

        DB::transaction(function () use ($request, $user, $id, $alasan) {
            $pesanan = $this->ambilPesanan($request, $id);

            if (in_array($pesanan->status, ['Dibatalkan', 'Selesai'], true)) {
                $this->gagal('Pesanan sudah berstatus ' . $pesanan->status, 409);
            }

            if (
                $user->role === 'pelanggan' && !in_array($pesanan->status, [
                    'Menunggu Pembayaran',
                    'Menunggu Verifikasi',
                ], true)
            ) {
                $this->gagal('Pesanan yang sudah diproses tidak bisa dibatalkan pelanggan', 409);
            }

            $stokDikembalikan = (bool) $pesanan->stok_dikembalikan;

            // Pemulihan stok mengikuti checkout: hanya menu satuan langsung.
            // Status pesanan dikunci sehingga pembatalan ganda tidak menambah stok lagi.
            if ($pesanan->stok_dikurangi && !$stokDikembalikan) {
                $detail = DB::table('detail_pesanan')
                    ->where('id_pesanan', $id)
                    ->orderBy('id_menu')
                    ->get();

                foreach ($detail as $item) {
                    if (!$item->id_menu || $item->kategori_snapshot === 'Paket') {
                        continue;
                    }

                    if ((int) $item->jumlah > 0) {
                        DB::table('menu_satuan')
                            ->where('id_menu', $item->id_menu)
                            ->increment('stok', (int) $item->jumlah);
                    }
                }

                $stokDikembalikan = true;
            }

            $nilai = [
                'status' => 'Dibatalkan',
                'catatan_batal' => $alasan,
                'tgl_batal' => $this->sekarang(),
                'dibatalkan_oleh' => $user->role,
                'stok_dikembalikan' => $stokDikembalikan,
            ];

            if ($user->role === 'pelanggan') {
                $nilai['dilihat_admin'] = false;
            } else {
                $nilai['dilihat_pelanggan'] = false;
            }

            DB::table('pesanan')->where('id_pesanan', $id)->update($nilai);

            // Tidak menghapus histori pembayaran atau melakukan refund otomatis.

            if ($user->role === 'pelanggan') {
                $this->notifikasiAdmin(
                    'Pesanan dibatalkan pelanggan',
                    $pesanan->no_invoice . ' dibatalkan oleh ' . $user->nama . ': ' . $alasan,
                    'peringatan'
                );
            } else {
                $this->notifikasi(
                    (int) $pesanan->id_pelanggan,
                    'Pesanan dibatalkan admin',
                    $pesanan->no_invoice . ' dibatalkan. Alasan: ' . $alasan,
                    'pesanan.html',
                    'peringatan'
                );
            }

            // Kurir yang sudah ditugaskan juga menerima pemberitahuan.
            $idKurir = DB::table('pengiriman')
                ->where('id_pesanan', $id)
                ->value('id_kurir');

            if ($idKurir) {
                $this->notifikasi(
                    (int) $idKurir,
                    'Tugas antar dibatalkan',
                    'Pesanan ' . $pesanan->no_invoice . ' telah dibatalkan.',
                    'kurir.html',
                    'peringatan'
                );
            }
        }, 3);

        return $this->hasilPesanan($request, $id, 'Pesanan dibatalkan');
    }

    // Konfirmasi pesanan selesai, oleh pelanggan atau admin.
    public function selesai(Request $request, int $id)
    {
        $this->cekRole($request);
        $user = $request->user();

        DB::transaction(function () use ($request, $user, $id) {
            $pesanan = $this->ambilPesanan($request, $id);

            if ($user->role === 'pelanggan' && $pesanan->status !== 'Terkirim') {
                $this->gagal('Pesanan hanya bisa dikonfirmasi saat berstatus Terkirim', 409);
            }

            if (
                $user->role === 'admin' &&
                !in_array($pesanan->status, ['Terkirim', 'Siap Diambil'], true)
            ) {
                $this->gagal('Pesanan hanya bisa diselesaikan dari status Terkirim atau Siap Diambil', 409);
            }

            $nilai = [
                'status' => 'Selesai',
                'tgl_selesai' => $this->sekarang(),
                'dikonfirmasi_oleh' => $user->role,
            ];

            if ($user->role === 'pelanggan') {
                $nilai['dilihat_admin'] = false;
            } else {
                $nilai['dilihat_pelanggan'] = false;
            }

            DB::table('pesanan')->where('id_pesanan', $id)->update($nilai);

            if ($pesanan->cara_serah === 'Antar') {
                DB::table('pengiriman')
                    ->where('id_pesanan', $id)
                    ->update(['status_kirim' => 'Selesai']);
            }

            if ($user->role === 'pelanggan') {
                $this->notifikasiAdmin(
                    'Pesanan dikonfirmasi diterima',
                    $pesanan->no_invoice . ' sudah dikonfirmasi oleh ' . $user->nama . '.',
                    'sukses'
                );
            } else {
                $this->notifikasi(
                    (int) $pesanan->id_pelanggan,
                    'Pesanan selesai',
                    $pesanan->no_invoice . ' telah selesai. Terima kasih sudah memesan.',
                    'pesanan.html',
                    'sukses'
                );
            }
        }, 3);

        return $this->hasilPesanan($request, $id, 'Pesanan selesai');
    }

    private function cekRole(Request $request): void
    {
        if (!in_array($request->user()->role, ['admin', 'pelanggan'], true)) {
            $this->gagal('Akses ditolak', 403);
        }
    }

    private function ambilPesanan(Request $request, int $id)
    {
        $user = $request->user();

        $query = DB::table('pesanan')->where('id_pesanan', $id);

        if ($user->role === 'pelanggan') {
            $query->where('id_pelanggan', $user->id_pengguna);
        }

        $pesanan = $query->lockForUpdate()->first();

        if (!$pesanan) {
            $this->gagal('Pesanan tidak ditemukan', 404);
        }

        return $pesanan;
    }

    private function notifikasiAdmin(string $judul, string $pesan, string $kategori): void
    {
        $admins = DB::table('pengguna')
            ->where('role', 'admin')
            ->where('aktif', true)
            ->pluck('id_pengguna');

        foreach ($admins as $admin) {
            $this->notifikasi(
                (int) $admin,
                $judul,
                $pesan,
                'admin-pesanan.html',
                $kategori
            );
        }
    }

    private function notifikasi(
        int $idPengguna,
        string $judul,
        string $pesan,
        string $tautan,
        string $kategori
    ): void {
        DB::table('notifikasi_in_app')->insert([
            'id_pengguna' => $idPengguna,
            'judul' => $judul,
            'pesan' => mb_substr($pesan, 0, 255),
            'tautan' => $tautan,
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

    private function sekarang(): string
    {
        return now('Asia/Jakarta')->format('Y-m-d H:i:s');
    }

    private function gagal(string $pesan, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'ok' => false,
            'message' => $pesan,
        ], $status));
    }
}
