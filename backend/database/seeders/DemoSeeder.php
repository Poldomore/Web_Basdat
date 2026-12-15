<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoSeeder extends Seeder
{
    /**
     * Seed the demo user, default shipping address, and sample cart items.
     */
    public function run(): void
    {
        $user = User::updateOrCreate(
            ['email' => 'demo@lastsurprise.test'],
            [
                'username' => 'demo',
                'name' => 'Demo Customer',
                'password' => Hash::make('password'),
            ]
        );

        Address::updateOrCreate(
            [
                'user_id' => $user->id,
                'recipient_name' => 'Demo Customer',
            ],
            [
                'phone' => '+62 000-0000-0000',
                'street' => 'Sample Street 01',
                'city' => 'Demo City',
                'is_default' => true,
            ]
        );

        $demoCart = [
            ['model' => 'GEL-Kayano 14', 'size' => '43', 'quantity' => 1],
            ['model' => '9060 "Sea Salt"', 'size' => '42', 'quantity' => 1],
            ['model' => 'Chuck 70', 'size' => '42', 'quantity' => 1],
        ];

        foreach ($demoCart as $row) {
            $product = Product::where('model', $row['model'])->first();
            if (! $product) {
                continue;
            }

            CartItem::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'product_id' => $product->id,
                    'size' => $row['size'],
                ],
                [
                    'quantity' => $row['quantity'],
                ]
            );
        }
    }
}
