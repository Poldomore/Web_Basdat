<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DemoSeeder extends Seeder
{
    /**
     * Seed demo user, default address, and sample cart items using 100% raw SQL.
     */
    public function run(): void
    {
        $now = now()->toDateTimeString();
        $passwordHash = Hash::make('password');

        $existingUser = DB::selectOne('SELECT id FROM users WHERE email = ? LIMIT 1', ['demo@lastsurprise.test']);
        if ($existingUser) {
            DB::update(
                'UPDATE users SET username = ?, name = ?, password = ?, updated_at = ? WHERE id = ?',
                ['demo', 'Demo Customer', $passwordHash, $now, $existingUser->id]
            );
            $userId = (int) $existingUser->id;
        } else {
            DB::insert(
                'INSERT INTO users (username, name, email, password, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
                ['demo', 'Demo Customer', 'demo@lastsurprise.test', $passwordHash, $now, $now]
            );
            $userId = (int) DB::getPdo()->lastInsertId();
        }

        $existingAddress = DB::selectOne(
            'SELECT id FROM addresses WHERE user_id = ? AND recipient_name = ? LIMIT 1',
            [$userId, 'Demo Customer']
        );
        if ($existingAddress) {
            DB::update(
                'UPDATE addresses SET phone = ?, street = ?, city = ?, is_default = ?, updated_at = ? WHERE id = ?',
                ['+62 000-0000-0000', 'Sample Street 01', 'Demo City', 1, $now, $existingAddress->id]
            );
        } else {
            DB::insert(
                'INSERT INTO addresses (user_id, recipient_name, phone, street, city, is_default, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [$userId, 'Demo Customer', '+62 000-0000-0000', 'Sample Street 01', 'Demo City', 1, $now, $now]
            );
        }

        $demoCart = [
            ['model' => 'GEL-Kayano 14', 'size' => '43', 'quantity' => 1],
            ['model' => '9060 "Sea Salt"', 'size' => '42', 'quantity' => 1],
            ['model' => 'Chuck 70', 'size' => '42', 'quantity' => 1],
        ];

        foreach ($demoCart as $row) {
            $product = DB::selectOne('SELECT id FROM products WHERE model = ? LIMIT 1', [$row['model']]);
            if (! $product) {
                continue;
            }

            $existingCart = DB::selectOne(
                'SELECT id FROM cart_items WHERE user_id = ? AND product_id = ? AND size = ? LIMIT 1',
                [$userId, $product->id, $row['size']]
            );

            if ($existingCart) {
                DB::update(
                    'UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?',
                    [$row['quantity'], $now, $existingCart->id]
                );
            } else {
                DB::insert(
                    'INSERT INTO cart_items (user_id, product_id, size, quantity, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?)',
                    [$userId, $product->id, $row['size'], $row['quantity'], $now, $now]
                );
            }
        }
    }
}
