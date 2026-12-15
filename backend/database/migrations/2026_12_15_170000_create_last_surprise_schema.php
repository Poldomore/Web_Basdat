<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

return new class extends Migration
{
    public function up(): void
    {
        $path = DB::getDriverName() === 'sqlite'
            ? database_path('sql/schema.sqlite.sql')
            : database_path('sql/schema.sql');

        DB::unprepared(File::get($path));
    }

    public function down(): void
    {
        $tables = [
            'order_items',
            'orders',
            'wishlists',
            'cart_items',
            'addresses',
            'products',
            'categories',
            'brands',
            'api_tokens',
            'users',
        ];

        foreach ($tables as $table) {
            DB::statement("DROP TABLE IF EXISTS {$table}");
        }
    }
};
