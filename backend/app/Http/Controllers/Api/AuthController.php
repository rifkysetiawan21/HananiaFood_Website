<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pengguna;
use App\Models\Pelanggan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'nama' => 'required|string|max:100',
            'username' => 'required|string|max:50',
            'password' => 'required|string|min:8|max:72',
            'noTelp' => 'required|string|max:20',
            'alamat' => 'required|string',
            'setujuDataPribadi' => 'required|accepted'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }

        if (Pengguna::where('username', $request->username)->exists()) {
            return response()->json([
                'ok' => false,
                'message' => 'Username sudah dipakai',
                'errors' => [
                    'username' => ['Username sudah dipakai']
                ]
            ], 409);
        }

        $pengguna = DB::transaction(function () use ($request) {
            $pengguna = Pengguna::create([
                'nama' => $request->nama,
                'username' => $request->username,
                'password_hash' => Hash::driver('bcrypt')->make($request->password),
                'no_telp' => $request->noTelp,
                'role' => 'pelanggan',
                'aktif' => false
            ]);

            Pelanggan::create([
                'id_pengguna' => $pengguna->id_pengguna,
                'alamat' => $request->alamat,
                'setuju_data_pribadi' => true
            ]);

            return $pengguna;
        });

        return response()->json([
            'ok' => true,
            'message' => 'Registrasi berhasil. Menunggu aktivasi admin.',
            'data' => [
                'user' => $this->formatUser($pengguna)
            ]
        ], 201);
    }
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'username' => 'required|string',
            'password' => 'required|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }

        $pengguna = Pengguna::where(
            'username',
            $request->username
        )->first();

        if (
            !$pengguna || !Hash::check(
                $request->password,
                $pengguna->password_hash
            )
        ) {
            return response()->json([
                'ok' => false,
                'message' => 'Username atau password salah'
            ], 401);
        }

        if (!$pengguna->aktif) {
            return response()->json([
                'ok' => false,
                'message' => 'Akun belum aktif atau dinonaktifkan'
            ], 403);
        }

        Auth::guard('web')->login($pengguna);

        $request->session()->regenerate();

        return response()->json([
            'ok' => true,
            'message' => 'Login berhasil',
            'data' => [
                'user' => $this->formatUser($pengguna)
            ]
        ], 200);
    }
    public function logout(Request $request)
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return response()->json([
            'ok' => true,
            'message' => 'Logout berhasil',
            'data' => (object) []
        ], 200);
    }
    public function me(Request $request)
    {
        $pengguna = $request->user();

        return response()->json([
            'ok' => true,
            'message' => 'OK',
            'data' => [
                'user' => $this->formatUser($pengguna)
            ]
        ], 200);
    }
    public function profile(Request $request)
    {
        $pengguna = $request->user();

        $validator = Validator::make($request->all(), [
            'nama' => 'required|string|max:100',
            'noTelp' => 'required|string|max:20',
            'alamat' => $pengguna->role === 'pelanggan'
                ? 'required|string'
                : 'nullable'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }

        DB::transaction(function () use ($request, $pengguna) {
            $pengguna->update([
                'nama' => $request->nama,
                'no_telp' => $request->noTelp
            ]);

            if ($pengguna->role === 'pelanggan') {
                $pengguna->pelanggan()->update([
                    'alamat' => $request->alamat
                ]);
            }
        });

        $pengguna->refresh();

        return response()->json([
            'ok' => true,
            'message' => 'Profil diperbarui',
            'data' => [
                'user' => $this->formatUser($pengguna)
            ]
        ], 200);
    }
    public function password(Request $request)
    {
        $pengguna = $request->user();

        $validator = Validator::make($request->all(), [
            'passwordLama' => 'required|string',
            'passwordBaru' => 'required|string|min:8|max:72|different:passwordLama'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'ok' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors()
            ], 422);
        }

        if (
            !Hash::check(
                $request->passwordLama,
                $pengguna->password_hash
            )
        ) {
            return response()->json([
                'ok' => false,
                'message' => 'Password lama salah',
                'errors' => [
                    'passwordLama' => ['Password lama tidak sesuai']
                ]
            ], 400);
        }

        $pengguna->update([
            'password_hash' => Hash::driver('bcrypt')
                ->make($request->passwordBaru)
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'Password berhasil diubah',
            'data' => (object) []
        ], 200);
    }

    private function formatUser(Pengguna $pengguna): array
    {
        $alamat = '';
        $kendaraan = '';
        $extra = [];

        if ($pengguna->role === 'pelanggan') {
            $pengguna->loadMissing('pelanggan');
            $alamat = $pengguna->pelanggan?->alamat ?? '';
        } elseif ($pengguna->role === 'kurir') {
            $pengguna->loadMissing('kurir');
            $kendaraan = $pengguna->kurir?->kendaraan ?? '';
            $extra['tersedia'] = (bool) $pengguna->kurir?->tersedia;
        }

        return [
            'username' => $pengguna->username,
            'nama' => $pengguna->nama,
            'role' => $pengguna->role,
            'noTelp' => $pengguna->no_telp,
            'alamat' => $alamat,
            'kendaraan' => $kendaraan,
            'aktif' => $pengguna->aktif,
            ...$extra,
        ];
    }
}