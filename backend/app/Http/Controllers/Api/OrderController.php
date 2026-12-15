<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    private const SHIPPING_COSTS = [
        'regular' => 5.00,
        'express' => 10.00,
    ];

    public function index(Request $request): JsonResponse
    {
        $orders = $request->user()
            ->orders()
            ->with('items')
            ->latest('id')
            ->get();

        return response()->json($orders);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        abort_unless($order->user_id === $request->user()->id, 403, 'Forbidden.');

        return response()->json($order->load('items'));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'address_id' => ['required', 'integer'],
            'shipping_method' => ['required', 'in:regular,express'],
            'payment_method' => ['required', 'in:card,wallet,bank'],
        ]);

        $order = DB::transaction(function () use ($request, $validated) {
            $user = $request->user();

            $address = $user->addresses()->find($validated['address_id']);
            if (! $address) {
                throw ValidationException::withMessages([
                    'address_id' => ['The selected address does not belong to you.'],
                ]);
            }

            $cartItems = $user->cartItems()
                ->with('product.brand')
                ->lockForUpdate()
                ->get();

            if ($cartItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => ['Cart is empty.'],
                ]);
            }

            $shippingCost = self::SHIPPING_COSTS[$validated['shipping_method']];
            $subtotal = 0.0;
            $itemsPayload = [];

            foreach ($cartItems as $item) {
                $unitPrice = (float) $item->product->price;
                $lineTotal = round($unitPrice * $item->quantity, 2);
                $subtotal = round($subtotal + $lineTotal, 2);

                $brandName = $item->product->brand?->name;
                $productName = $brandName
                    ? "{$brandName} {$item->product->model}"
                    : $item->product->model;

                $itemsPayload[] = [
                    'product_id' => $item->product_id,
                    'product_name' => $productName,
                    'size' => $item->size,
                    'quantity' => $item->quantity,
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ];
            }

            $total = round($subtotal + $shippingCost, 2);

            $order = $user->orders()->create([
                'order_number' => $this->generateOrderNumber(),
                'recipient_name' => $address->recipient_name,
                'phone' => $address->phone,
                'street' => $address->street,
                'city' => $address->city,
                'shipping_method' => $validated['shipping_method'],
                'shipping_cost' => $shippingCost,
                'payment_method' => $validated['payment_method'],
                'subtotal' => $subtotal,
                'total' => $total,
                'status' => 'pending',
            ]);

            $order->items()->createMany($itemsPayload);
            $user->cartItems()->delete();

            return $order->load('items');
        });

        return response()->json($order, 201);
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        abort_unless($order->user_id === $request->user()->id, 403, 'Forbidden.');

        if ($order->status !== 'pending') {
            return response()->json([
                'message' => 'Only pending orders can be cancelled.',
            ], 422);
        }

        $order->update(['status' => 'cancelled']);

        return response()->json($order->load('items'));
    }

    private function generateOrderNumber(): string
    {
        do {
            $number = 'LS-'.now()->format('ymd').Str::upper(Str::random(4));
        } while (Order::where('order_number', $number)->exists());

        return $number;
    }
}
