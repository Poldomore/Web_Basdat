<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;

        $rows = DB::select(
            'SELECT ci.id, ci.user_id, ci.product_id, ci.size, ci.quantity, ci.created_at, ci.updated_at,
                    p.brand_id, p.category_id, p.model, p.audience, p.price, p.rating, p.reviews_count, p.image,
                    p.created_at AS product_created_at, p.updated_at AS product_updated_at,
                    b.name AS brand_name, b.logo AS brand_logo,
                    c.name AS category_name
             FROM cart_items ci
             INNER JOIN products p ON p.id = ci.product_id
             INNER JOIN brands b ON b.id = p.brand_id
             INNER JOIN categories c ON c.id = p.category_id
             WHERE ci.user_id = ?
             ORDER BY ci.id ASC',
            [$userId]
        );

        $items = array_map(fn (object $row) => $this->formatCartItem($row), $rows);

        $subtotal = array_reduce($items, static function (float $carry, array $item): float {
            return $carry + ((float) $item['product']['price'] * $item['quantity']);
        }, 0.0);

        return response()->json([
            'items' => $items,
            'subtotal' => number_format($subtotal, 2, '.', ''),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer'],
            'size' => ['required', 'string', 'max:10'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:99'],
        ]);

        $productExists = DB::selectOne('SELECT id FROM products WHERE id = ? LIMIT 1', [(int) $validated['product_id']]);
        if (! $productExists) {
            throw ValidationException::withMessages([
                'product_id' => ['The selected product does not exist.'],
            ]);
        }

        $userId = (int) $request->attributes->get('auth_user')->id;
        $productId = (int) $validated['product_id'];
        $quantity = (int) ($validated['quantity'] ?? 1);
        $now = now()->toDateTimeString();

        $existing = DB::selectOne(
            'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND size = ? LIMIT 1',
            [$userId, $productId, $validated['size']]
        );

        if ($existing) {
            $cartItemId = (int) $existing->id;
            DB::update(
                'UPDATE cart_items SET quantity = quantity + ?, updated_at = ? WHERE id = ?',
                [$quantity, $now, $cartItemId]
            );
            $status = 200;
        } else {
            DB::insert(
                'INSERT INTO cart_items (user_id, product_id, size, quantity, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
                [$userId, $productId, $validated['size'], $quantity, $now, $now]
            );
            $cartItemId = (int) DB::getPdo()->lastInsertId();
            $status = 201;
        }

        return response()->json($this->findFormattedCartItem($cartItemId), $status);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;
        $existing = DB::selectOne('SELECT id, user_id FROM cart_items WHERE id = ? LIMIT 1', [$id]);

        abort_if(! $existing, 404, 'Cart item not found.');
        abort_unless((int) $existing->user_id === $userId, 403, 'Forbidden.');

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        DB::update(
            'UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?',
            [(int) $validated['quantity'], now()->toDateTimeString(), $id]
        );

        return response()->json($this->findFormattedCartItem($id));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;
        $existing = DB::selectOne('SELECT id, user_id FROM cart_items WHERE id = ? LIMIT 1', [$id]);

        abort_if(! $existing, 404, 'Cart item not found.');
        abort_unless((int) $existing->user_id === $userId, 403, 'Forbidden.');

        DB::delete('DELETE FROM cart_items WHERE id = ?', [$id]);

        return response()->json([
            'message' => 'Cart item removed.',
        ]);
    }

    public function clear(Request $request): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;
        DB::delete('DELETE FROM cart_items WHERE user_id = ?', [$userId]);

        return response()->json([
            'message' => 'Cart cleared.',
        ]);
    }

    private function findFormattedCartItem(int $id): array
    {
        $row = DB::selectOne(
            'SELECT ci.id, ci.user_id, ci.product_id, ci.size, ci.quantity, ci.created_at, ci.updated_at,
                    p.brand_id, p.category_id, p.model, p.audience, p.price, p.rating, p.reviews_count, p.image,
                    p.created_at AS product_created_at, p.updated_at AS product_updated_at,
                    b.name AS brand_name, b.logo AS brand_logo,
                    c.name AS category_name
             FROM cart_items ci
             INNER JOIN products p ON p.id = ci.product_id
             INNER JOIN brands b ON b.id = p.brand_id
             INNER JOIN categories c ON c.id = p.category_id
             WHERE ci.id = ?
             LIMIT 1',
            [$id]
        );

        return $this->formatCartItem($row);
    }

    private function formatCartItem(object $row): array
    {
        return [
            'id' => (int) $row->id,
            'user_id' => (int) $row->user_id,
            'product_id' => (int) $row->product_id,
            'size' => $row->size,
            'quantity' => (int) $row->quantity,
            'created_at' => $row->created_at,
            'updated_at' => $row->updated_at,
            'product' => [
                'id' => (int) $row->product_id,
                'brand_id' => (int) $row->brand_id,
                'category_id' => (int) $row->category_id,
                'model' => $row->model,
                'audience' => $row->audience,
                'price' => number_format((float) $row->price, 2, '.', ''),
                'rating' => $row->rating !== null ? number_format((float) $row->rating, 1, '.', '') : null,
                'reviews_count' => (int) $row->reviews_count,
                'image' => $row->image,
                'created_at' => $row->product_created_at,
                'updated_at' => $row->product_updated_at,
                'brand' => [
                    'id' => (int) $row->brand_id,
                    'name' => $row->brand_name,
                    'logo' => $row->brand_logo,
                ],
                'category' => [
                    'id' => (int) $row->category_id,
                    'name' => $row->category_name,
                ],
            ],
        ];
    }
}
