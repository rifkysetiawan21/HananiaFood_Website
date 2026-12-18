<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class NotifikasiController extends Controller
{
    // Hanya membaca notifikasi milik akun yang sedang login.
    public function index(Request $request)
    {
        $user = $request->user();

        $notifikasi = DB::table('notifikasi_in_app')
            ->where('id_pengguna', $user->id_pengguna)
            ->orderByDesc('id_notifikasi')
            ->limit(100)
            ->get()
            ->map(fn($n) => $this->formatNotifikasi($n, $user->username));

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => $notifikasi,
        ]);
    }

    // Notifikasi manual hanya boleh dibuat admin.
    public function tambah(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            $this->gagal('Akses ditolak', 403);
        }

        $validator = Validator::make($request->all(), [
            'tujuan' => 'required|string|max:100',
            'judul' => 'required|string|max:120',
            'pesan' => 'required|string|max:255',
            'tautan' => [
                'nullable',
                'string',
                'max:120',
                'regex:/^[a-zA-Z0-9_-]+\.html(?:\?id=[0-9]+)?$/'
            ],
            'kategori' => 'nullable|in:info,pesanan,bayar,sukses,peringatan',
        ]);

        if ($validator->fails()) {
            $this->gagal($validator->errors()->first());
        }

        $data = $validator->validated();
        $tujuan = $data['tujuan'];

        $query = DB::table('pengguna')->where('aktif', true);

        if (str_starts_with($tujuan, 'role:')) {
            $role = substr($tujuan, 5);

            if (!in_array($role, ['admin', 'pelanggan', 'kurir'], true)) {
                $this->gagal('Role tujuan tidak valid');
            }

            $query->where('role', $role);
        } elseif ($tujuan !== 'semua') {
            $query->where('username', $tujuan);
        }

        $penerima = $query->pluck('id_pengguna');

        if ($penerima->isEmpty()) {
            $this->gagal('Penerima notifikasi tidak ditemukan', 404);
        }

        $idPertama = DB::transaction(function () use ($penerima, $data) {
            $idPertama = null;
            foreach ($penerima as $idPengguna) {
                $id = DB::table('notifikasi_in_app')->insertGetId([
                    'id_pengguna' => $idPengguna,
                    'judul' => $data['judul'],
                    'pesan' => $data['pesan'],
                    'tautan' => $data['tautan'] ?? null,
                    'kategori' => $data['kategori'] ?? 'info',
                    'dibaca' => false,
                    'dibuat_pada' => now('Asia/Jakarta')->format('Y-m-d H:i:s'),
                ]);

                $idPertama ??= $id;
            }

            return $idPertama;
        }, 3);

        $item = DB::table('notifikasi_in_app')
            ->where('id_notifikasi', $idPertama)->first();

        $hasil = $this->formatNotifikasi($item, $tujuan);
        $hasil['jumlahPenerima'] = $penerima->count();

        return response()->json([
            'ok' => true,
            'message' => 'Notifikasi ditambahkan',
            'data' => $hasil,
        ], 201);
    }

    public function baca(Request $request, int $id)
    {
        $query = DB::table('notifikasi_in_app')
            ->where('id_notifikasi', $id)
            ->where('id_pengguna', $request->user()->id_pengguna);

        if (!$query->exists()) {
            $this->gagal('Notifikasi tidak ditemukan', 404);
        }

        $query->update(['dibaca' => true]);

        return response()->json([
            'ok' => true,
            'message' => 'Ditandai dibaca',
            'data' => null,
        ]);
    }

    public function bacaSemua(Request $request)
    {
        DB::table('notifikasi_in_app')
            ->where('id_pengguna', $request->user()->id_pengguna)
            ->where('dibaca', false)
            ->update(['dibaca' => true]);

        return response()->json([
            'ok' => true,
            'message' => 'Semua notifikasi ditandai dibaca',
            'data' => null,
        ]);
    }

    private function formatNotifikasi($n, string $tujuan): array
    {
        return [
            'id' => (int) $n->id_notifikasi,
            'tujuan' => $tujuan,
            'judul' => $n->judul,
            'pesan' => $n->pesan,
            'tautan' => $n->tautan ?? '',
            'kategori' => $n->kategori,
            'dibaca' => (bool) $n->dibaca,
            'tanggal' => Carbon::parse($n->dibuat_pada, 'Asia/Jakarta')->toIso8601String(),
        ];
    }

    private function gagal(string $pesan, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'ok' => false,
            'message' => $pesan,
        ], $status));
    }
}
