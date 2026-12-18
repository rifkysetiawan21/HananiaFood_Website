<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaketCatering extends Model
{
    protected $table = 'paket_catering';

    protected $primaryKey = 'id_menu';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'id_menu',
        'diskon_persen',
        'minimal_porsi'
    ];

    protected $casts = [
        'diskon_persen' => 'decimal:2'
    ];

    public function menu()
    {
        return $this->belongsTo(Menu::class, 'id_menu', 'id_menu');
    }
    public function komponen()
    {
        return $this->belongsToMany(
            MenuSatuan::class,
            'paket_catering_item',
            'id_paket',
            'id_menu_satuan'
        )->withPivot('jumlah_komponen');
    }
}