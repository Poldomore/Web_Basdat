<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = $request->user()
            ->cartItems()
            ->with(['product.brand', 'product.category'])
            ->orderBy('id')
            ->get();

        $subtotal = $items->reduce(function (float $carry, CartItem $item) {
            return $carry + ((float) $item->product->price * $item->quantity);
        }, 0.0);

        return response()->json([
            'items' => $items,
            'subtotal' => number_format($subtotal, 2, '.', ''),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'size' => ['required', 'string', 'max:10'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:99'],
        ]);

        $quantity = $validated['quantity'] ?? 1;

        $item = CartItem::where('user_id', $request->user()->id)
            ->where('product_id', $validated['product_id'])
            ->where('size', $validated['size'])
            ->first();

        if ($item) {
            $item->increment('quantity', $quantity);
            $status = 200;
        } else {
            $item = CartItem::create([
                'user_id' => $request->user()->id,
                'product_id' => $validated['product_id'],
                'size' => $validated['size'],
                'quantity' => $quantity,
            ]);
            $status = 201;
        }

        $item->load(['product.brand', 'product.category']);

        return response()->json($item, $status);
    }

    public function update(Request $request, CartItem $cartItem): JsonResponse
    {
        abort_unless($cartItem->user_id === $request->user()->id, 403, 'Forbidden.');

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $cartItem->update(['quantity' => $validated['quantity']]);
        $cartItem->load(['product.brand', 'product.category']);

        return response()->json($cartItem);
    }

    public function destroy(Request $request, CartItem $cartItem): JsonResponse
    {
        abort_unless($cartItem->user_id === $request->user()->id, 403, 'Forbidden.');

        $cartItem->delete();

        return response()->json([
            'message' => 'Cart item removed.',
        ]);
    }

    public function clear(Request $request): JsonResponse
    {
        $request->user()->cartItems()->delete();

        return response()->json([
            'message' => 'Cart cleared.',
        ]);
    }
}
