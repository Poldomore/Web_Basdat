<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WishlistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;

        $rows = DB::select(
            'SELECT w.id, w.user_id, w.product_id, w.created_at, w.updated_at,
                    p.brand_id, p.category_id, p.model, p.audience, p.price, p.rating, p.reviews_count, p.image,
                    b.name AS brand_name, b.logo AS brand_logo,
                    c.name AS category_name
             FROM wishlists w
             INNER JOIN products p ON p.id = w.product_id
             INNER JOIN brands b ON b.id = p.brand_id
             INNER JOIN categories c ON c.id = p.category_id
             WHERE w.user_id = ?
             ORDER BY w.id DESC',
            [$userId]
        );

        return response()->json(array_map(fn (object $row) => $this->formatWishlist($row), $rows));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer'],
        ]);

        $productId = (int) $validated['product_id'];
        if (! DB::selectOne('SELECT id FROM products WHERE id = ? LIMIT 1', [$productId])) {
            throw ValidationException::withMessages([
                'product_id' => ['The selected product does not exist.'],
            ]);
        }

        $userId = (int) $request->attributes->get('auth_user')->id;
        $existing = DB::selectOne(
            'SELECT id FROM wishlists WHERE user_id = ? AND product_id = ? LIMIT 1',
            [$userId, $productId]
        );

        if ($existing) {
            $wishlistId = (int) $existing->id;
            $status = 200;
        } else {
            $now = now()->toDateTimeString();
            DB::insert(
                'INSERT INTO wishlists (user_id, product_id, created_at, updated_at) VALUES (?, ?, ?, ?)',
                [$userId, $productId, $now, $now]
            );
            $wishlistId = (int) DB::getPdo()->lastInsertId();
            $status = 201;
        }

        $row = DB::selectOne(
            'SELECT w.id, w.user_id, w.product_id, w.created_at, w.updated_at,
                    p.brand_id, p.category_id, p.model, p.audience, p.price, p.rating, p.reviews_count, p.image,
                    b.name AS brand_name, b.logo AS brand_logo,
                    c.name AS category_name
             FROM wishlists w
             INNER JOIN products p ON p.id = w.product_id
             INNER JOIN brands b ON b.id = p.brand_id
             INNER JOIN categories c ON c.id = p.category_id
             WHERE w.id = ?
             LIMIT 1',
            [$wishlistId]
        );

        return response()->json($this->formatWishlist($row), $status);
    }

    public function destroy(Request $request, int $productId): JsonResponse
    {
        $product = DB::selectOne('SELECT id FROM products WHERE id = ? LIMIT 1', [$productId]);
        abort_if(! $product, 404, 'Product not found.');

        $userId = (int) $request->attributes->get('auth_user')->id;
        DB::delete('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [$userId, $productId]);

        return response()->json([
            'message' => 'Removed from wishlist.',
        ]);
    }

    private function formatWishlist(object $row): array
    {
        return [
            'id' => (int) $row->id,
            'user_id' => (int) $row->user_id,
            'product_id' => (int) $row->product_id,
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
