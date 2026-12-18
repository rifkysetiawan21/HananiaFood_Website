<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class PengirimanController extends Controller
{
    public function daftarKurir(Request $request)
    {
        $this->cekRole($request, ['admin']);

        $kurir = DB::table('kurir as k')
            ->join('pengguna as u', 'u.id_pengguna', '=', 'k.id_pengguna')
            ->where('u.role', 'kurir')
            ->where('u.aktif', true)
            ->orderBy('u.nama')
            ->get([
                'u.username',
                'u.nama',
                'u.no_telp',
                'u.role',
                'u.aktif',
                'k.kendaraan',
                'k.tersedia'
            ])
            ->map(fn($k) => [
                'username' => $k->username,
                'nama' => $k->nama,
                'noTelp' => $k->no_telp,
                'role' => $k->role,
                'aktif' => (bool) $k->aktif,
                'kendaraan' => $k->kendaraan,
                'tersedia' => (bool) $k->tersedia,
            ]);

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => $kurir,
        ]);
    }

    // Admin menugaskan kurir setelah pesanan selesai dikemas.
    public function tetapkanKurir(Request $request, int $id)
    {
        $this->cekRole($request, ['admin']);

        $data = $this->validasi($request, [
            'kurirUsername' => 'required|string|max:50',
            'jadwal' => 'nullable|date_format:Y-m-d',
            'estimasiTiba' => 'required|date_format:H:i',
            'catatanKirim' => 'nullable|string|max:255',
        ]);

        DB::transaction(function () use ($request, $id, $data) {
            $pesanan = $this->ambilPesanan($id, true);
            $kirim = $this->ambilPengiriman($id, true);

            if (
                $pesanan->cara_serah !== 'Antar' ||
                !in_array($pesanan->status, ['Siap Dikirim', 'Dikirim'], true)
            ) {
                $this->gagal('Pesanan belum siap dikirim', 409);
            }

            if (in_array($kirim->status_bukti_antar ?? '', ['menunggu', 'terverifikasi'], true)) {
                $this->gagal('Tidak dapat mengganti kurir saat bukti antar sedang diverifikasi atau diterima', 409);
            }

            $kurir = DB::table('kurir as k')
                ->join('pengguna as u', 'u.id_pengguna', '=', 'k.id_pengguna')
                ->where('u.username', $data['kurirUsername'])
                ->where('u.role', 'kurir')
                ->where('u.aktif', true)
                ->where('k.tersedia', true)
                ->select('u.id_pengguna', 'u.nama')
                ->first();

            if (!$kurir) {
                $this->gagal('Kurir tidak ditemukan atau tidak tersedia');
            }

            DB::table('pengiriman')->updateOrInsert(
                ['id_pesanan' => $id],
                [
                    'id_kurir' => $kurir->id_pengguna,
                    'jadwal_kirim' => $data['jadwal'] ?? $pesanan->tgl_butuh,
                    'estimasi_tiba' => $data['estimasiTiba'],
                    'catatan_kirim' => $data['catatanKirim'] ?? null,
                    'status_kirim' => 'Dikirim',
                    'status_bukti_antar' => '',
                    'alasan_tolak_bukti' => null,
                    'catatan_antar' => null,
                    'catatan_serah_terima' => null,
                    'bukti_antar_path' => null,
                    'tgl_unggah_bukti' => null,
                    'tgl_verifikasi_antar' => null,
                    'tanggal_terima' => null,
                ]
            );

            DB::table('pesanan')->where('id_pesanan', $id)->update([
                'status' => 'Dikirim',
                'dilihat_pelanggan' => false,
            ]);

            $this->notifikasi(
                (int) $kurir->id_pengguna,
                'Tugas antar baru',
                'Tugas antar pesanan ' . $pesanan->no_invoice . '.',
                'kurir.html',
                'pesanan'
            );

            $this->notifikasi(
                (int) $pesanan->id_pelanggan,
                'Pesanan sedang dikirim',
                $pesanan->no_invoice . ' dikirim oleh ' . $kurir->nama .
                ', estimasi tiba ' . $data['estimasiTiba'] . ' WIB.',
                'pesanan.html',
                'pesanan'
            );
        }, 3);

        return $this->hasilPesanan($request, $id, 'Kurir ditugaskan dan pengantaran dimulai');
    }

    // Admin atau kurir yang ditugaskan boleh memperbarui estimasi.
    public function ubahEstimasi(Request $request, int $id)
    {
        $this->cekRole($request, ['admin', 'kurir']);

        $data = $this->validasi($request, [
            'estimasiTiba' => 'required|date_format:H:i',
        ]);

        DB::transaction(function () use ($request, $id, $data) {
            $pesanan = $this->ambilPesanan($id, true);
            $kirim = $this->ambilPengiriman($id, true);

            $this->cekPenugasan($request, $kirim);

            if ($pesanan->status !== 'Dikirim') {
                $this->gagal('Pesanan tidak sedang dikirim', 409);
            }

            DB::table('pengiriman')->where('id_pesanan', $id)->update([
                'estimasi_tiba' => $data['estimasiTiba'],
            ]);

            $this->notifikasi(
                (int) $pesanan->id_pelanggan,
                'Estimasi tiba diperbarui',
                'Estimasi tiba ' . $pesanan->no_invoice . ' pukul ' . $data['estimasiTiba'] . ' WIB.',
                'pesanan.html',
                'info'
            );
        }, 3);

        return $this->hasilPesanan($request, $id, 'Estimasi tiba diperbarui');
    }

    // Bukti antar dikirim oleh kurir pemilik tugas.
    public function unggahBuktiAntar(Request $request, int $id)
    {
        $this->cekRole($request, ['kurir']);

        $pesanan = $this->ambilPesanan($id);
        $kirim = $this->ambilPengiriman($id);
        $this->cekPenugasan($request, $kirim);
        $this->cekBolehUnggah($pesanan, $kirim);

        $data = $this->validasi($request, [
            'buktiAntar' => 'nullable|required_without:dataUrl|file|image|mimes:jpg,jpeg,png,webp|max:5120',
            'dataUrl' => 'nullable|required_without:buktiAntar|string|max:7000000',
            'catatanSerahTerima' => 'nullable|string|max:255',
        ]);

        if ($request->hasFile('buktiAntar')) {
            $isi = file_get_contents($request->file('buktiAntar')->getRealPath());
        } else {
            $dataUrl = $data['dataUrl'] ?? '';

            if (!preg_match('#^data:image/(?:jpeg|png|webp);base64,#', $dataUrl, $cocok)) {
                $this->gagal('Format bukti harus JPG, PNG, atau WebP');
            }

            $isi = base64_decode(substr($dataUrl, strlen($cocok[0])), true);
        }

        if ($isi === false || $isi === '' || strlen($isi) > 5 * 1024 * 1024) {
            $this->gagal('File tidak valid atau melebihi 5 MB');
        }

        $info = @getimagesizefromstring($isi);
        $ekstensi = match ($info['mime'] ?? '') {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => null,
        };

        if (!$ekstensi) {
            $this->gagal('Bukti pengiriman bukan gambar yang valid');
        }

        $path = 'bukti-pengiriman/' . Str::uuid() . '.' . $ekstensi;

        if (!Storage::disk('local')->put($path, $isi)) {
            $this->gagal('Gagal menyimpan bukti pengiriman', 500);
        }

        try {
            DB::transaction(function () use ($request, $id, $data, $path) {
                $pesanan = $this->ambilPesanan($id, true);
                $kirim = $this->ambilPengiriman($id, true);

                $this->cekPenugasan($request, $kirim);
                $this->cekBolehUnggah($pesanan, $kirim);

                DB::table('pengiriman')->where('id_pesanan', $id)->update([
                    'bukti_antar_path' => $path,
                    'catatan_serah_terima' => $data['catatanSerahTerima'] ?? null,
                    'tgl_unggah_bukti' => $this->sekarang(),
                    'status_bukti_antar' => 'menunggu',
                    'alasan_tolak_bukti' => null,
                    'catatan_antar' => null,
                    'tgl_verifikasi_antar' => null,
                ]);

                DB::table('pesanan')->where('id_pesanan', $id)->update([
                    'dilihat_admin' => false,
                ]);

                $admins = DB::table('pengguna')->where('role', 'admin')
                    ->where('aktif', true)->pluck('id_pengguna');

                foreach ($admins as $admin) {
                    $this->notifikasi(
                        (int) $admin,
                        'Bukti pengiriman masuk',
                        'Bukti antar ' . $pesanan->no_invoice . ' menunggu verifikasi.',
                        'admin-kirim.html',
                        'pesanan'
                    );
                }
            }, 3);
        } catch (\Throwable $e) {
            Storage::disk('local')->delete($path);
            throw $e;
        }

        return $this->hasilPesanan($request, $id, 'Bukti pengiriman dikirim untuk verifikasi admin');
    }

    public function verifikasiAntar(Request $request, int $id)
    {
        $this->cekRole($request, ['admin']);

        $data = $this->validasi($request, [
            'diterima' => 'required|boolean',
            'catatan' => 'nullable|string|max:255',
        ]);

        $diterima = $request->boolean('diterima');
        $catatan = trim($data['catatan'] ?? '');

        if (!$diterima && mb_strlen($catatan) < 3) {
            $this->gagal('Alasan penolakan minimal 3 karakter');
        }

        $hapusPath = DB::transaction(function () use ($id, $diterima, $catatan) {
            $pesanan = $this->ambilPesanan($id, true);
            $kirim = $this->ambilPengiriman($id, true);

            if (
                $pesanan->status !== 'Dikirim' || !$kirim ||
                $kirim->status_bukti_antar !== 'menunggu' ||
                !$kirim->bukti_antar_path
            ) {
                $this->gagal('Tidak ada bukti pengiriman yang menunggu verifikasi', 409);
            }

            if ($diterima && !Storage::disk('local')->exists($kirim->bukti_antar_path)) {
                $this->gagal('File bukti pengiriman tidak ditemukan', 409);
            }

            if ($diterima) {
                DB::table('pengiriman')->where('id_pesanan', $id)->update([
                    'status_kirim' => 'Terkirim',
                    'status_bukti_antar' => 'terverifikasi',
                    'tgl_verifikasi_antar' => $this->sekarang(),
                    'tanggal_terima' => $kirim->tgl_unggah_bukti ?: $this->sekarang(),
                    'alasan_tolak_bukti' => null,
                    'catatan_antar' => $catatan ?: null,
                ]);

                DB::table('pesanan')->where('id_pesanan', $id)->update([
                    'status' => 'Terkirim',
                    'dilihat_pelanggan' => false,
                ]);

                $this->notifikasi(
                    (int) $pesanan->id_pelanggan,
                    'Pesanan telah tiba',
                    $pesanan->no_invoice . ' telah tiba. Silakan konfirmasi penerimaan.',
                    'pesanan.html',
                    'sukses'
                );

                if ($kirim->id_kurir) {
                    $this->notifikasi(
                        (int) $kirim->id_kurir,
                        'Bukti antar diverifikasi',
                        'Bukti antar ' . $pesanan->no_invoice . ' telah diterima.',
                        'kurir.html',
                        'sukses'
                    );
                }

                return null;
            }

            DB::table('pengiriman')->where('id_pesanan', $id)->update([
                'status_bukti_antar' => 'ditolak',
                'bukti_antar_path' => null,
                'alasan_tolak_bukti' => $catatan,
                'catatan_antar' => $catatan,
                'tgl_unggah_bukti' => null,
                'tgl_verifikasi_antar' => null,
            ]);

            if ($kirim->id_kurir) {
                $this->notifikasi(
                    (int) $kirim->id_kurir,
                    'Bukti pengiriman perlu diulang',
                    $pesanan->no_invoice . ': ' . $catatan,
                    'kurir.html',
                    'peringatan'
                );
            }

            return $kirim->bukti_antar_path;
        }, 3);

        if ($hapusPath) {
            Storage::disk('local')->delete($hapusPath);
        }

        return $this->hasilPesanan($request, $id, $diterima
            ? 'Bukti pengiriman terverifikasi'
            : 'Kurir diminta mengunggah ulang bukti');
    }

    // Foto hanya boleh dibuka admin, pemilik pesanan, atau kurir yang ditugaskan.
    public function lihatBuktiAntar(Request $request, int $id)
    {
        $pesanan = $this->ambilPesanan($id);
        $kirim = $this->ambilPengiriman($id);
        $user = $request->user();

        $diizinkan = $user->role === 'admin'
            || ($user->role === 'pelanggan' &&
                (int) $pesanan->id_pelanggan === (int) $user->id_pengguna)
            || ($user->role === 'kurir' && $kirim &&
                (int) $kirim->id_kurir === (int) $user->id_pengguna);

        if (!$diizinkan) {
            $this->gagal('Akses ditolak', 403);
        }

        if (!$kirim || !$kirim->bukti_antar_path) {
            $this->gagal('Bukti pengiriman belum tersedia', 404);
        }

        /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
        $disk = Storage::disk('local');

        if (!$disk->exists($kirim->bukti_antar_path)) {
            $this->gagal('File bukti pengiriman tidak ditemukan', 404);
        }

        $mime = match (strtolower(pathinfo($kirim->bukti_antar_path, PATHINFO_EXTENSION))) {
            'jpg', 'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            default => null,
        };

        if (!$mime) {
            $this->gagal('Format bukti tidak valid', 404);
        }

        return $disk->response($kirim->bukti_antar_path, null, [
            'Content-Type' => $mime,
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function ambilPesanan(int $id, bool $lock = false)
    {
        $query = DB::table('pesanan')->where('id_pesanan', $id);
        if ($lock) {
            $query->lockForUpdate();
        }
        $pesanan = $query->first();

        if (!$pesanan) {
            $this->gagal('Pesanan tidak ditemukan', 404);
        }

        return $pesanan;
    }

    private function ambilPengiriman(int $id, bool $lock = false)
    {
        $query = DB::table('pengiriman')->where('id_pesanan', $id);
        if ($lock) {
            $query->lockForUpdate();
        }
        return $query->first();
    }

    private function cekPenugasan(Request $request, $kirim): void
    {
        if (!$kirim) {
            $this->gagal('Pengiriman tidak ditemukan', 404);
        }

        if (
            $request->user()->role === 'kurir' &&
            (int) $kirim->id_kurir !== (int) $request->user()->id_pengguna
        ) {
            $this->gagal('Tugas antar ini bukan milik akun kurir aktif', 403);
        }
    }

    private function cekBolehUnggah($pesanan, $kirim): void
    {
        if (
            $pesanan->status !== 'Dikirim' || !$kirim ||
            in_array($kirim->status_bukti_antar, ['menunggu', 'terverifikasi'], true)
        ) {
            $this->gagal('Bukti antar belum dapat diunggah', 409);
        }
    }

    private function cekRole(Request $request, array $role): void
    {
        if (!in_array($request->user()->role, $role, true)) {
            $this->gagal('Akses ditolak', 403);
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
