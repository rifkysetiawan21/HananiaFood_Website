<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MenuSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {

            // Kategori menu
            DB::table('kategori_menu')->insert([
                ['id_kategori' => 1, 'nama_kategori' => 'Nasi Box'],
                ['id_kategori' => 2, 'nama_kategori' => 'Snack'],
                ['id_kategori' => 3, 'nama_kategori' => 'Minuman'],
                ['id_kategori' => 4, 'nama_kategori' => 'Paket']
            ]);

            // Data menu
            $menus = [
                [1, 1, 'satuan', 'Nasi Box Ayam Bakar', 'Nasi, ayam bakar, lalapan, sambal.', 25000, 'nasi-box-ayam-bakar.jpg'],
                [2, 1, 'satuan', 'Nasi Kuning Komplit', 'Nasi kuning, telur, serundeng, perkedel.', 22000, 'nasi-kuning-komplit.jpg'],
                [3, 2, 'satuan', 'Risoles Ragout', 'Isi ragout ayam dan sayur.', 5000, 'risoles-ragout.jpg'],
                [4, 3, 'satuan', 'Es Teh Manis', 'Teh seduh dingin.', 4000, 'es-teh-manis.jpg'],
                [5, 4, 'paket', 'Paket Rapat', 'Satu nasi box, satu snack, satu minuman.', 0, 'paket-rapat.jpg'],
                [6, 1, 'satuan', 'Nasi Box Rendang Daging', 'Nasi putih, rendang daging sapi empuk, daun singkong rebus, telur balado, sambal ijo.', 32000, 'nasi-box-rendang-daging.jpg'],
                [7, 1, 'satuan', 'Nasi Box Ayam Kremes', 'Nasi hangat, ayam goreng kremes renyah, tahu tempe bacem, lalapan segar, sambal terasi.', 26000, 'nasi-box-ayam-kremes.jpg'],
                [8, 2, 'satuan', 'Snack Box 3 Isian', 'Lemper ayam bakar, kue sus vla vanila, dan kroket kentang isi daging.', 14000, 'snack-box-3-isian.jpg'],
                [9, 2, 'satuan', 'Pastel Ayam Telur', 'Kulit renyah berisi suwiran ayam gurih, wortel, kentang, dan potongan telur rebus.', 6000, 'pastel-ayam-telur.jpg'],
                [10, 2, 'satuan', 'Brownies Kukus Potong', 'Brownies cokelat kukus lembut dengan taburan keju parut dan irisan almon.', 7000, 'brownies-kukus-potong.jpg'],
                [11, 3, 'satuan', 'Es Jeruk Peras Murni', 'Perasan jeruk manis segar dengan es batu dan sedikit gula cair alami.', 8000, 'es-jeruk-peras-murni.jpg'],
                [12, 3, 'satuan', 'Wedang Jahe Rempah', 'Seduhan jahe merah bakar, serai, kayu manis, dan gula aren dalam botol 250 ml.', 10000, 'wedang-jahe-rempah.jpg'],
                [13, 3, 'satuan', 'Infused Water Lemon Mint', 'Air mineral dingin dengan irisan lemon segar, timun, dan daun mint dalam botol 330 ml.', 9000, 'infused-water-lemon-mint.jpg'],
                [14, 4, 'paket', 'Paket Arisan Keluarga', 'Nasi box rendang daging, pastel ayam telur, dan es jeruk peras murni untuk acara keluarga.', 0, 'paket-arisan-keluarga.jpg'],
                [15, 4, 'paket', 'Paket Syukuran Tumpeng Mini', 'Nasi kuning komplit gaya tumpeng mini, brownies kukus potong, dan wedang jahe rempah.', 0, 'paket-syukuran-tumpeng-mini.jpg'],
                [16, 4, 'paket', 'Paket Coffee Break Kantor', 'Snack box 3 isian, brownies kukus potong, dan infused water lemon mint untuk jeda rapat.', 0, 'paket-coffee-break-kantor.jpg']
            ];

            foreach ($menus as $menu) {
                DB::table('menu')->insert([
                    'id_menu' => $menu[0],
                    'id_kategori' => $menu[1],
                    'jenis_menu' => $menu[2],
                    'nama' => $menu[3],
                    'deskripsi' => $menu[4],
                    'harga_dasar' => $menu[5],
                    'foto_path' => $menu[6],
                    'tersedia' => true
                ]);
            }

            // Menu satuan dan stok
            $satuan = [
                [1, 'box', 100],
                [2, 'box', 100],
                [3, 'pcs', 200],
                [4, 'cup', 200],
                [6, 'box', 60],
                [7, 'box', 8],
                [8, 'box', 120],
                [9, 'pcs', 150],
                [10, 'pcs', 140],
                [11, 'cup', 150],
                [12, 'botol', 80],
                [13, 'botol', 90]
            ];

            foreach ($satuan as $item) {
                DB::table('menu_satuan')->insert([
                    'id_menu' => $item[0],
                    'satuan' => $item[1],
                    'stok' => $item[2]
                ]);
            }

            // Paket catering
            $paket = [
                [5, 10, 10],
                [14, 15, 25],
                [15, 12, 15],
                [16, 10, 20]
            ];

            foreach ($paket as $item) {
                DB::table('paket_catering')->insert([
                    'id_menu' => $item[0],
                    'diskon_persen' => $item[1],
                    'minimal_porsi' => $item[2]
                ]);
            }

            // Komponen paket catering
            $komponen = [
                [5, 1, 1],
                [5, 3, 1],
                [5, 4, 1],
                [14, 6, 1],
                [14, 9, 1],
                [14, 11, 1],
                [15, 2, 1],
                [15, 10, 1],
                [15, 12, 1],
                [16, 8, 1],
                [16, 10, 1],
                [16, 13, 1]
            ];

            foreach ($komponen as $item) {
                DB::table('paket_catering_item')->insert([
                    'id_paket' => $item[0],
                    'id_menu_satuan' => $item[1],
                    'jumlah_komponen' => $item[2]
                ]);
            }
        });
    }
}