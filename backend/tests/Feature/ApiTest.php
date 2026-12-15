<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ApiTest extends TestCase
{
    use RefreshDatabase;

    private function registerUser(string $username, string $email): array
    {
        $response = $this->postJson('/api/register', [
            'username' => $username,
            'email' => $email,
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
        ])->assertCreated();

        return [$response->json('token'), $response->json('user')];
    }

    public function test_health_and_products_listing_with_audience_includes_unisex(): void
    {
        $this->seed();
        $this->seed(); // verify raw SQL seeders are idempotent

        $countRow = DB::selectOne('SELECT COUNT(*) AS total FROM products');
        $this->assertSame(63, (int) $countRow->total);

        $this->getJson('/api')
            ->assertOk()
            ->assertJsonStructure(['name', 'version', 'docs']);

        $all = $this->getJson('/api/products?per_page=100')
            ->assertOk()
            ->assertJsonPath('total', 63);

        $this->assertCount(63, $all->json('data'));

        $menResponse = $this->getJson('/api/products?audience=Men&per_page=100')
            ->assertOk();

        $audiences = collect($menResponse->json('data'))->pluck('audience')->unique()->values();
        $this->assertTrue($audiences->contains('Men'));
        $this->assertTrue($audiences->contains('Unisex'));
        $this->assertFalse($audiences->contains('Women'));
        $this->assertFalse($audiences->contains('Kids'));

        $this->getJson('/api/brands')
            ->assertOk()
            ->assertJsonStructure([['id', 'name', 'logo', 'products_count']]);

        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJsonStructure([['id', 'name', 'products_count']]);
    }

    public function test_register_and_login_by_username_and_logout(): void
    {
        $this->seed();

        [$token] = $this->registerUser('rizky_dev', 'rizky@example.com');

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('username', 'rizky_dev');

        $login = $this->postJson('/api/login', [
            'login' => 'rizky_dev',
            'password' => 'secret123',
        ]);

        $login->assertOk()
            ->assertJsonPath('user.email', 'rizky@example.com')
            ->assertJsonStructure(['user', 'token']);

        $this->postJson('/api/login', [
            'login' => 'rizky_dev',
            'password' => 'wrongpass',
        ])->assertStatus(422);

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertStatus(401);
    }

    public function test_unauthenticated_cart_returns_401_json(): void
    {
        $this->getJson('/api/cart')
            ->assertStatus(401)
            ->assertJsonStructure(['message']);
    }

    public function test_cart_add_twice_increments_quantity(): void
    {
        $this->seed();
        [$token] = $this->registerUser('cartuser', 'cartuser@example.com');

        $product = DB::selectOne('SELECT id FROM products ORDER BY id ASC LIMIT 1');

        $this->withToken($token)
            ->postJson('/api/cart', [
                'product_id' => (int) $product->id,
                'size' => '42',
                'quantity' => 1,
            ])->assertCreated()
            ->assertJsonPath('quantity', 1);

        $this->withToken($token)
            ->postJson('/api/cart', [
                'product_id' => (int) $product->id,
                'size' => '42',
                'quantity' => 2,
            ])->assertOk()
            ->assertJsonPath('quantity', 3);

        $this->withToken($token)
            ->getJson('/api/cart')
            ->assertOk()
            ->assertJsonCount(1, 'items')
            ->assertJsonPath('items.0.quantity', 3);
    }

    public function test_place_order_computes_totals_snapshots_items_and_clears_cart(): void
    {
        $this->seed();
        [$token] = $this->registerUser('buyer', 'buyer@example.com');

        $addressRes = $this->withToken($token)
            ->postJson('/api/addresses', [
                'recipient_name' => 'Buyer One',
                'phone' => '+62 811-1111-1111',
                'street' => 'Jl. Sudirman 10',
                'city' => 'Jakarta',
                'is_default' => true,
            ])->assertCreated();

        $addressId = $addressRes->json('id');

        $product = DB::selectOne(
            'SELECT p.id, p.model, p.price, b.name AS brand_name
             FROM products p
             INNER JOIN brands b ON b.id = p.brand_id
             ORDER BY p.id ASC LIMIT 1'
        );

        $this->withToken($token)
            ->postJson('/api/cart', [
                'product_id' => (int) $product->id,
                'size' => '43',
                'quantity' => 2,
            ])->assertCreated();

        $expectedSubtotal = number_format((float) $product->price * 2, 2, '.', '');
        $expectedTotal = number_format(((float) $product->price * 2) + 10.00, 2, '.', '');

        $orderRes = $this->withToken($token)
            ->postJson('/api/orders', [
                'address_id' => $addressId,
                'shipping_method' => 'express',
                'payment_method' => 'card',
            ]);

        $orderRes->assertCreated()
            ->assertJsonPath('recipient_name', 'Buyer One')
            ->assertJsonPath('subtotal', $expectedSubtotal)
            ->assertJsonPath('shipping_cost', '10.00')
            ->assertJsonPath('total', $expectedTotal)
            ->assertJsonPath('status', 'pending')
            ->assertJsonCount(1, 'items')
            ->assertJsonPath('items.0.product_name', "{$product->brand_name} {$product->model}")
            ->assertJsonPath('items.0.quantity', 2);

        $this->withToken($token)
            ->getJson('/api/cart')
            ->assertOk()
            ->assertJsonCount(0, 'items');

        $orderId = $orderRes->json('id');
        $this->withToken($token)
            ->patchJson("/api/orders/{$orderId}/cancel")
            ->assertOk()
            ->assertJsonPath('status', 'cancelled');

        $this->withToken($token)
            ->patchJson("/api/orders/{$orderId}/cancel")
            ->assertStatus(422);
    }

    public function test_cannot_place_order_with_empty_cart(): void
    {
        $this->seed();
        [$token] = $this->registerUser('emptycart', 'emptycart@example.com');

        $addressRes = $this->withToken($token)
            ->postJson('/api/addresses', [
                'recipient_name' => 'Empty User',
                'phone' => '+62 811-0000-0000',
                'street' => 'Jl. Kosong 1',
                'city' => 'Depok',
                'is_default' => true,
            ])->assertCreated();

        $this->withToken($token)
            ->postJson('/api/orders', [
                'address_id' => $addressRes->json('id'),
                'shipping_method' => 'regular',
                'payment_method' => 'bank',
            ])->assertStatus(422);
    }

    public function test_wishlist_is_idempotent_and_deletable(): void
    {
        $this->seed();
        [$token] = $this->registerUser('wishuser', 'wishuser@example.com');

        $product = DB::selectOne('SELECT id FROM products ORDER BY id ASC LIMIT 1');

        $this->withToken($token)
            ->postJson('/api/wishlist', ['product_id' => (int) $product->id])
            ->assertCreated();

        $this->withToken($token)
            ->postJson('/api/wishlist', ['product_id' => (int) $product->id])
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/wishlist')
            ->assertOk()
            ->assertJsonCount(1);

        $this->withToken($token)
            ->deleteJson("/api/wishlist/{$product->id}")
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/wishlist')
            ->assertOk()
            ->assertJsonCount(0);
    }
}
