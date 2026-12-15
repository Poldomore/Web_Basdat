<?php

namespace Tests\Feature;

use App\Models\Address;
use App\Models\Brand;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_and_products_listing_with_audience_includes_unisex(): void
    {
        $this->seed();
        $this->seed(); // verify idempotency

        $this->assertDatabaseCount('products', 63);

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

    public function test_register_and_login_by_username(): void
    {
        $this->seed();

        $register = $this->postJson('/api/register', [
            'username' => 'rizky_dev',
            'email' => 'rizky@example.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
        ]);

        $register->assertCreated()
            ->assertJsonPath('user.username', 'rizky_dev')
            ->assertJsonStructure(['user', 'token']);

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
        $user = User::factory()->create(['username' => 'cartuser']);
        Sanctum::actingAs($user);

        $product = Product::firstOrFail();

        $this->postJson('/api/cart', [
            'product_id' => $product->id,
            'size' => '42',
            'quantity' => 1,
        ])->assertCreated()
            ->assertJsonPath('quantity', 1);

        $this->postJson('/api/cart', [
            'product_id' => $product->id,
            'size' => '42',
            'quantity' => 2,
        ])->assertOk()
            ->assertJsonPath('quantity', 3);

        $this->getJson('/api/cart')
            ->assertOk()
            ->assertJsonCount(1, 'items')
            ->assertJsonPath('items.0.quantity', 3);
    }

    public function test_place_order_computes_totals_snapshots_items_and_clears_cart(): void
    {
        $this->seed();
        $user = User::factory()->create(['username' => 'buyer']);
        Sanctum::actingAs($user);

        $address = Address::create([
            'user_id' => $user->id,
            'recipient_name' => 'Buyer One',
            'phone' => '+62 811-1111-1111',
            'street' => 'Jl. Sudirman 10',
            'city' => 'Jakarta',
            'is_default' => true,
        ]);

        $product = Product::with('brand')->firstOrFail();

        $this->postJson('/api/cart', [
            'product_id' => $product->id,
            'size' => '43',
            'quantity' => 2,
        ])->assertCreated();

        $expectedSubtotal = number_format((float) $product->price * 2, 2, '.', '');
        $expectedTotal = number_format(((float) $product->price * 2) + 10.00, 2, '.', '');

        $orderRes = $this->postJson('/api/orders', [
            'address_id' => $address->id,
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
            ->assertJsonPath('items.0.product_name', "{$product->brand->name} {$product->model}")
            ->assertJsonPath('items.0.quantity', 2);

        $this->getJson('/api/cart')
            ->assertOk()
            ->assertJsonCount(0, 'items');

        $orderId = $orderRes->json('id');
        $this->patchJson("/api/orders/{$orderId}/cancel")
            ->assertOk()
            ->assertJsonPath('status', 'cancelled');

        $this->patchJson("/api/orders/{$orderId}/cancel")
            ->assertStatus(422);
    }

    public function test_cannot_place_order_with_empty_cart(): void
    {
        $this->seed();
        $user = User::factory()->create(['username' => 'emptycart']);
        Sanctum::actingAs($user);

        $address = Address::create([
            'user_id' => $user->id,
            'recipient_name' => 'Empty User',
            'phone' => '+62 811-0000-0000',
            'street' => 'Jl. Kosong 1',
            'city' => 'Depok',
            'is_default' => true,
        ]);

        $this->postJson('/api/orders', [
            'address_id' => $address->id,
            'shipping_method' => 'regular',
            'payment_method' => 'bank',
        ])->assertStatus(422);
    }

    public function test_wishlist_is_idempotent_and_deletable(): void
    {
        $this->seed();
        $user = User::factory()->create(['username' => 'wishuser']);
        Sanctum::actingAs($user);

        $product = Product::firstOrFail();

        $this->postJson('/api/wishlist', ['product_id' => $product->id])
            ->assertCreated();

        $this->postJson('/api/wishlist', ['product_id' => $product->id])
            ->assertOk();

        $this->getJson('/api/wishlist')
            ->assertOk()
            ->assertJsonCount(1);

        $this->deleteJson("/api/wishlist/{$product->id}")
            ->assertOk();

        $this->getJson('/api/wishlist')
            ->assertOk()
            ->assertJsonCount(0);
    }
}
