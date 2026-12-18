<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pengguna;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class PelangganController extends Controller
{
    public function index(Request $request)
    {
        $this->cekAdmin($request);

        $pelanggan = $this->queryPelanggan()
            ->orderBy('u.nama')
            ->get()
            ->map(fn($p) => $this->formatPelanggan($p));

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => $pelanggan,
        ]);
    }

    public function setAktif(Request $request, string $username)
    {
        $this->cekAdmin($request);

        $this->validasi($request, [
            'aktif' => 'required|boolean',
        ]);

        $aktif = $request->boolean('aktif');

        DB::transaction(function () use ($username, $aktif) {
            $pelanggan = $this->ambilPelanggan($username);

            DB::table('pengguna')
                ->where('id_pengguna', $pelanggan->id_pengguna)
                ->update(['aktif' => $aktif]);

            if (!$aktif) {
                $this->hapusSesi((int) $pelanggan->id_pengguna);
            } elseif (!$pelanggan->aktif) {
                DB::table('notifikasi_in_app')->insert([
                    'id_pengguna' => $pelanggan->id_pengguna,
                    'judul' => 'Akun diaktifkan',
                    'pesan' => 'Akun Hanania Food kamu sudah dapat digunakan untuk memesan.',
                    'tautan' => 'index.html',
                    'kategori' => 'sukses',
                ]);
            }
        }, 3);

        $pelanggan = $this->queryPelanggan()
            ->where('u.username', $username)->first();

        return response()->json([
            'ok' => true,
            'message' => $aktif ? 'Akun diaktifkan' : 'Akun dinonaktifkan',
            'data' => $this->formatPelanggan($pelanggan),
        ]);
    }

    public function resetPassword(Request $request, string $username)
    {
        $this->cekAdmin($request);

        $data = $this->validasi($request, [
            'passwordBaru' => 'required|string|min:8|max:72',
        ]);

        if (strlen($data['passwordBaru']) > 72) {
            $this->gagal('Kata sandi terlalu panjang');
        }

        $hash = Hash::make($data['passwordBaru']);

        DB::transaction(function () use ($username, $hash) {
            $pelanggan = $this->ambilPelanggan($username);

            DB::table('pengguna')
                ->where('id_pengguna', $pelanggan->id_pengguna)
                ->update(['password_hash' => $hash]);

            $this->hapusSesi((int) $pelanggan->id_pengguna);
        }, 3);

        return response()->json([
            'ok' => true,
            'message' => 'Kata sandi pelanggan direset',
            'data' => null,
        ]);
    }

    private function queryPelanggan()
    {
        return DB::table('pengguna as u')
            ->join('pelanggan as p', 'p.id_pengguna', '=', 'u.id_pengguna')
            ->where('u.role', 'pelanggan')
            ->select(
                'u.id_pengguna',
                'u.nama',
                'u.username',
                'u.no_telp',
                'u.role',
                'u.aktif',
                'p.alamat',
                'p.setuju_data_pribadi'
            );
    }

    private function ambilPelanggan(string $username)
    {
        $pelanggan = $this->queryPelanggan()
            ->where('u.username', $username)
            ->lockForUpdate()
            ->first();

        if (!$pelanggan) {
            $this->gagal('Pelanggan tidak ditemukan', 404);
        }

        return $pelanggan;
    }

    private function formatPelanggan($p): array
    {
        return [
            'username' => $p->username,
            'nama' => $p->nama,
            'role' => $p->role,
            'noTelp' => $p->no_telp,
            'alamat' => $p->alamat ?? '',
            'aktif' => (bool) $p->aktif,
            'setujuDataPribadi' => (bool) $p->setuju_data_pribadi,
        ];
    }

    // Cabut sesi database dan token Sanctum setelah reset/nonaktif.
    private function hapusSesi(int $id): void
    {
        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $id)
                ->delete();
        }

        DB::table('personal_access_tokens')
            ->where('tokenable_type', (new Pengguna())->getMorphClass())
            ->where('tokenable_id', $id)
            ->delete();
    }

    private function cekAdmin(Request $request): void
    {
        if ($request->user()->role !== 'admin') {
            $this->gagal('Hanya admin yang dapat mengelola pelanggan', 403);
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

    private function gagal(string $pesan, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'ok' => false,
            'message' => $pesan,
        ], $status));
    }
}
