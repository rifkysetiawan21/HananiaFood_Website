<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MenuSatuan extends Model
{
    protected $table = 'menu_satuan';

    protected $primaryKey = 'id_menu';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'id_menu',
        'satuan',
        'stok'
    ];

    public function menu()
    {
        return $this->belongsTo(
            Menu::class,
            'id_menu',
            'id_menu'
        );
    }
}