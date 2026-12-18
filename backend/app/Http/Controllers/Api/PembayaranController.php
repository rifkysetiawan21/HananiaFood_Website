<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class PembayaranController extends Controller
{
    // Pelanggan mengubah metode sebelum bukti pembayaran diverifikasi.
    public function ubahMetode(Request $request, int $id)
    {
        $this->cekRole($request, 'pelanggan');

        $data = $this->validasi($request, [
            'metode' => 'required|in:Transfer BCA,Transfer Bank,QRIS',
        ]);

        DB::transaction(function () use ($request, $id, $data) {
            $pesanan = $this->ambilPesanan($request, $id, true);

            $this->cekStatus($pesanan, 'Menunggu Pembayaran');

            $bayar = $this->pembayaranTerakhir($id, true);

            if ($bayar && $bayar->status === 'Menunggu Pembayaran') {
                DB::table('pembayaran')
                    ->where('id_pembayaran', $bayar->id_pembayaran)
                    ->update(['metode' => $data['metode']]);
            } elseif (!$bayar || $bayar->status === 'Ditolak') {
                DB::table('pembayaran')->insert([
                    'id_pesanan' => $id,
                    'metode' => $data['metode'],
                    'nominal' => $pesanan->total_harga,
                    'status' => 'Menunggu Pembayaran',
                ]);
            } else {
                $this->gagal('Pembayaran tidak dapat diubah', 409);
            }
        }, 3);

        return $this->hasilPesanan($request, $id, 'Metode pembayaran diperbarui');
    }

    // Bukti dapat berupa multipart file atau dataUrl JSON dari frontend.
    public function unggahBukti(Request $request, int $id)
    {
        $this->cekRole($request, 'pelanggan');
        $pesanan = $this->ambilPesanan($request, $id);
        $this->cekStatus($pesanan, 'Menunggu Pembayaran');

        $data = $this->validasi($request, [
            'bukti' => 'nullable|required_without:dataUrl|file|image|mimes:jpg,jpeg,png,webp|max:5120',
            'dataUrl' => 'nullable|required_without:bukti|string|max:7000000',
            'namaPengirim' => 'nullable|string|max:100',
            'catatanPengirim' => 'nullable|string|max:255',
            'metode' => 'nullable|in:Transfer BCA,Transfer Bank,QRIS',
        ]);

        if ($request->hasFile('bukti')) {
            $isi = file_get_contents($request->file('bukti')->getRealPath());
        } else {
            $dataUrl = $data['dataUrl'] ?? '';

            if (!preg_match('#^data:image/(?:jpeg|png|webp);base64,#', $dataUrl, $cocok)) {
                $this->gagal('Format bukti harus JPG, PNG, atau WebP');
            }

            $isi = base64_decode(substr($dataUrl, strlen($cocok[0])), true);
        }

        if ($isi === false || $isi === '' || strlen($isi) > 5 * 1024 * 1024) {
            $this->gagal('Bukti pembayaran tidak valid atau melebihi 5 MB');
        }

        $info = @getimagesizefromstring($isi);

        $ekstensi = match ($info['mime'] ?? '') {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => null,
        };

        if (!$ekstensi) {
            $this->gagal('Bukti pembayaran bukan gambar yang valid');
        }

        // Simpan privat, bukan di public/storage.
        $path = 'bukti-pembayaran/' . Str::uuid() . '.' . $ekstensi;

        if (!Storage::disk('local')->put($path, $isi)) {
            $this->gagal('Gagal menyimpan bukti pembayaran', 500);
        }

        try {
            DB::transaction(function () use ($request, $id, $data, $path) {
                // Periksa ulang setelah memperoleh lock agar status tidak bentrok.
                $pesanan = $this->ambilPesanan($request, $id, true);
                $this->cekStatus($pesanan, 'Menunggu Pembayaran');

                $bayar = $this->pembayaranTerakhir($id, true);
                $metode = $data['metode'] ?? $bayar->metode ?? 'Transfer BCA';

                $nilai = [
                    'metode' => $metode,
                    'nominal' => $pesanan->total_harga,
                    'bukti_path' => $path,
                    'nama_pengirim' => $data['namaPengirim'] ?? null,
                    'catatan_pengirim' => $data['catatanPengirim'] ?? null,
                    'tgl_unggah_bukti' => $this->sekarang(),
                    'status' => 'Menunggu Verifikasi',
                ];

                if ($bayar && $bayar->status === 'Menunggu Pembayaran') {
                    DB::table('pembayaran')
                        ->where('id_pembayaran', $bayar->id_pembayaran)
                        ->update($nilai);
                } elseif (!$bayar || $bayar->status === 'Ditolak') {
                    // Bukti lama tetap tersimpan sebagai riwayat penolakan.
                    $nilai['id_pesanan'] = $id;
                    DB::table('pembayaran')->insert($nilai);
                } else {
                    $this->gagal('Bukti pembayaran sudah dikirim', 409);
                }

                DB::table('pesanan')->where('id_pesanan', $id)->update([
                    'status' => 'Menunggu Verifikasi',
                    'dilihat_admin' => false,
                ]);

                $admins = DB::table('pengguna')
                    ->where('role', 'admin')
                    ->where('aktif', true)
                    ->pluck('id_pengguna');

                foreach ($admins as $admin) {
                    $this->notifikasi(
                        (int) $admin,
                        'Bukti pembayaran masuk',
                        'Bukti pembayaran ' . $pesanan->no_invoice . ' menunggu verifikasi.',
                        'admin-bayar.html',
                        'bayar'
                    );
                }
            }, 3);
        } catch (\Throwable $e) {
            Storage::disk('local')->delete($path);
            throw $e;
        }

        return $this->hasilPesanan($request, $id, 'Bukti pembayaran dikirim');
    }

    // Admin menerima atau menolak bukti pembayaran secara manual.
    public function verifikasi(Request $request, int $id)
    {
        $this->cekRole($request, 'admin');

        $data = $this->validasi($request, [
            'diterima' => 'required|boolean',
            'catatan' => 'nullable|string|max:255',
        ]);

        $diterima = $request->boolean('diterima');
        $catatan = trim($data['catatan'] ?? '');

        if (!$diterima && mb_strlen($catatan) < 3) {
            $this->gagal('Alasan penolakan minimal 3 karakter');
        }

        DB::transaction(function () use ($request, $id, $diterima, $catatan) {
            $pesanan = $this->ambilPesanan($request, $id, true);
            $this->cekStatus($pesanan, 'Menunggu Verifikasi');

            $bayar = $this->pembayaranTerakhir($id, true);

            if (!$bayar || $bayar->status !== 'Menunggu Verifikasi' || !$bayar->bukti_path) {
                $this->gagal('Belum ada bukti pembayaran untuk diverifikasi', 409);
            }

            if (!Storage::disk('local')->exists($bayar->bukti_path)) {
                $this->gagal('File bukti pembayaran tidak ditemukan', 409);
            }

            $waktu = $this->sekarang();

            DB::table('pembayaran')
                ->where('id_pembayaran', $bayar->id_pembayaran)
                ->update([
                    'status' => $diterima ? 'Diterima' : 'Ditolak',
                    'catatan_admin' => $catatan ?: null,
                    'tanggal_bayar' => $diterima ? $waktu : null,
                    'tgl_verifikasi' => $diterima ? $waktu : null,
                    'tgl_tolak' => $diterima ? null : $waktu,
                    'id_admin_verifikator' => $request->user()->id_pengguna,
                ]);

            DB::table('pesanan')->where('id_pesanan', $id)->update([
                'status' => $diterima ? 'Diterima' : 'Menunggu Pembayaran',
                'dilihat_pelanggan' => false,
            ]);

            $pesan = $diterima
                ? 'Pembayaran ' . $pesanan->no_invoice . ' diterima dan segera diproses.'
                : 'Bukti ' . $pesanan->no_invoice . ' ditolak: ' . $catatan;

            $this->notifikasi(
                (int) $pesanan->id_pelanggan,
                $diterima ? 'Pembayaran diverifikasi' : 'Pembayaran perlu diperbaiki',
                $pesan,
                $diterima ? 'pesanan.html' : 'bayar.html?id=' . $id,
                $diterima ? 'sukses' : 'peringatan'
            );
        }, 3);

        return $this->hasilPesanan(
            $request,
            $id,
            $diterima ? 'Pembayaran diterima' : 'Pembayaran ditolak'
        );
    }

    // Hanya admin atau pelanggan pemilik pesanan boleh melihat bukti.
    public function lihatBukti(Request $request, int $id)
    {
        $this->ambilPesanan($request, $id);

        $bayar = $this->pembayaranTerakhir($id);

        if (!$bayar || !$bayar->bukti_path) {
            $this->gagal('Bukti pembayaran belum tersedia', 404);
        }

        /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
        $disk = Storage::disk('local');

        if (!$disk->exists($bayar->bukti_path)) {
            $this->gagal('File bukti pembayaran tidak ditemukan', 404);
        }

        $mime = match (strtolower(pathinfo($bayar->bukti_path, PATHINFO_EXTENSION))) {
            'jpg', 'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            default => null,
        };

        if (!$mime) {
            $this->gagal('Format bukti tidak valid', 404);
        }

        return $disk->response($bayar->bukti_path, 'bukti-pembayaran.' .
            pathinfo($bayar->bukti_path, PATHINFO_EXTENSION), [
            'Content-Type' => $mime,
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function ambilPesanan(Request $request, int $id, bool $lock = false)
    {
        $user = $request->user();

        $query = DB::table('pesanan')->where('id_pesanan', $id);

        if ($user->role === 'pelanggan') {
            $query->where('id_pelanggan', $user->id_pengguna);
        } elseif ($user->role !== 'admin') {
            $this->gagal('Akses ditolak', 403);
        }

        if ($lock) {
            $query->lockForUpdate();
        }

        $pesanan = $query->first();

        if (!$pesanan) {
            $this->gagal('Pesanan tidak ditemukan', 404);
        }

        return $pesanan;
    }

    private function pembayaranTerakhir(int $id, bool $lock = false)
    {
        $query = DB::table('pembayaran')
            ->where('id_pesanan', $id)
            ->orderByDesc('id_pembayaran');

        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    private function cekRole(Request $request, string $role): void
    {
        if ($request->user()->role !== $role) {
            $this->gagal('Akses ditolak', 403);
        }
    }

    private function cekStatus($pesanan, string $status): void
    {
        if ($pesanan->status !== $status) {
            $this->gagal('Pesanan harus berstatus ' . $status, 409);
        }
    }

    private function validasi(Request $request, array $aturan): array
    {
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
