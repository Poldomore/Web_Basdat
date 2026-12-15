<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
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
        $userId = (int) $request->attributes->get('auth_user')->id;

        $orderRows = DB::select(
            'SELECT id, order_number, user_id, recipient_name, phone, street, city,
                    shipping_method, shipping_cost, payment_method, subtotal, total, status,
                    created_at, updated_at
             FROM orders
             WHERE user_id = ?
             ORDER BY id DESC',
            [$userId]
        );

        if (empty($orderRows)) {
            return response()->json([]);
        }

        $orderIds = array_map(static fn (object $row): int => (int) $row->id, $orderRows);
        $placeholders = implode(', ', array_fill(0, count($orderIds), '?'));

        $itemRows = DB::select(
            "SELECT id, order_id, product_id, product_name, size, quantity, unit_price, line_total, created_at, updated_at
             FROM order_items
             WHERE order_id IN ({$placeholders})
             ORDER BY id ASC",
            $orderIds
        );

        $itemsByOrder = [];
        foreach ($itemRows as $itemRow) {
            $itemsByOrder[(int) $itemRow->order_id][] = $this->formatOrderItem($itemRow);
        }

        $orders = array_map(
            fn (object $row) => $this->formatOrder($row, $itemsByOrder[(int) $row->id] ?? []),
            $orderRows
        );

        return response()->json($orders);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;
        $orderRow = DB::selectOne('SELECT * FROM orders WHERE id = ? LIMIT 1', [$id]);

        abort_if(! $orderRow, 404, 'Order not found.');
        abort_unless((int) $orderRow->user_id === $userId, 403, 'Forbidden.');

        return response()->json($this->loadFormattedOrder($id));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'address_id' => ['required', 'integer'],
            'shipping_method' => ['required', 'in:regular,express'],
            'payment_method' => ['required', 'in:card,wallet,bank'],
        ]);

        $userId = (int) $request->attributes->get('auth_user')->id;

        $orderId = DB::transaction(function () use ($userId, $validated): int {
            $address = DB::selectOne(
                'SELECT id, recipient_name, phone, street, city FROM addresses WHERE id = ? AND user_id = ? LIMIT 1',
                [(int) $validated['address_id'], $userId]
            );

            if (! $address) {
                throw ValidationException::withMessages([
                    'address_id' => ['The selected address does not belong to you.'],
                ]);
            }

            $cartItems = DB::select(
                'SELECT ci.id, ci.product_id, ci.size, ci.quantity, p.model, p.price, b.name AS brand_name
                 FROM cart_items ci
                 INNER JOIN products p ON p.id = ci.product_id
                 INNER JOIN brands b ON b.id = p.brand_id
                 WHERE ci.user_id = ?
                 ORDER BY ci.id ASC',
                [$userId]
            );

            if (empty($cartItems)) {
                throw ValidationException::withMessages([
                    'cart' => ['Cart is empty.'],
                ]);
            }

            $shippingCost = self::SHIPPING_COSTS[$validated['shipping_method']];
            $subtotal = 0.0;
            $itemsPayload = [];

            foreach ($cartItems as $item) {
                $unitPrice = (float) $item->price;
                $quantity = (int) $item->quantity;
                $lineTotal = round($unitPrice * $quantity, 2);
                $subtotal = round($subtotal + $lineTotal, 2);

                $productName = $item->brand_name
                    ? "{$item->brand_name} {$item->model}"
                    : $item->model;

                $itemsPayload[] = [
                    'product_id' => (int) $item->product_id,
                    'product_name' => $productName,
                    'size' => $item->size,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ];
            }

            $total = round($subtotal + $shippingCost, 2);
            $orderNumber = $this->generateOrderNumber();
            $now = now()->toDateTimeString();

            DB::insert(
                'INSERT INTO orders (
                    order_number, user_id, recipient_name, phone, street, city,
                    shipping_method, shipping_cost, payment_method, subtotal, total, status,
                    created_at, updated_at
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    $orderNumber,
                    $userId,
                    $address->recipient_name,
                    $address->phone,
                    $address->street,
                    $address->city,
                    $validated['shipping_method'],
                    $shippingCost,
                    $validated['payment_method'],
                    $subtotal,
                    $total,
                    'pending',
                    $now,
                    $now,
                ]
            );

            $orderId = (int) DB::getPdo()->lastInsertId();

            foreach ($itemsPayload as $item) {
                DB::insert(
                    'INSERT INTO order_items (
                        order_id, product_id, product_name, size, quantity, unit_price, line_total, created_at, updated_at
                     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [
                        $orderId,
                        $item['product_id'],
                        $item['product_name'],
                        $item['size'],
                        $item['quantity'],
                        $item['unit_price'],
                        $item['line_total'],
                        $now,
                        $now,
                    ]
                );
            }

            DB::delete('DELETE FROM cart_items WHERE user_id = ?', [$userId]);

            return $orderId;
        });

        return response()->json($this->loadFormattedOrder($orderId), 201);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;
        $orderRow = DB::selectOne('SELECT id, user_id, status FROM orders WHERE id = ? LIMIT 1', [$id]);

        abort_if(! $orderRow, 404, 'Order not found.');
        abort_unless((int) $orderRow->user_id === $userId, 403, 'Forbidden.');

        if ($orderRow->status !== 'pending') {
            return response()->json([
                'message' => 'Only pending orders can be cancelled.',
            ], 422);
        }

        DB::update(
            'UPDATE orders SET status = ?, updated_at = ? WHERE id = ?',
            ['cancelled', now()->toDateTimeString(), $id]
        );

        return response()->json($this->loadFormattedOrder($id));
    }

    private function generateOrderNumber(): string
    {
        do {
            $number = 'LS-'.now()->format('ymd').Str::upper(Str::random(4));
            $exists = DB::selectOne('SELECT id FROM orders WHERE order_number = ? LIMIT 1', [$number]);
        } while ($exists);

        return $number;
    }

    private function loadFormattedOrder(int $orderId): array
    {
        $orderRow = DB::selectOne('SELECT * FROM orders WHERE id = ? LIMIT 1', [$orderId]);
        $itemRows = DB::select('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [$orderId]);

        return $this->formatOrder(
            $orderRow,
            array_map(fn (object $item) => $this->formatOrderItem($item), $itemRows)
        );
    }

    private function formatOrder(object $row, array $items): array
    {
        return [
            'id' => (int) $row->id,
            'order_number' => $row->order_number,
            'user_id' => (int) $row->user_id,
            'recipient_name' => $row->recipient_name,
            'phone' => $row->phone,
            'street' => $row->street,
            'city' => $row->city,
            'shipping_method' => $row->shipping_method,
            'shipping_cost' => number_format((float) $row->shipping_cost, 2, '.', ''),
            'payment_method' => $row->payment_method,
            'subtotal' => number_format((float) $row->subtotal, 2, '.', ''),
            'total' => number_format((float) $row->total, 2, '.', ''),
            'status' => $row->status,
            'created_at' => $row->created_at,
            'updated_at' => $row->updated_at,
            'items' => $items,
        ];
    }

    private function formatOrderItem(object $row): array
    {
        return [
            'id' => (int) $row->id,
            'order_id' => (int) $row->order_id,
            'product_id' => $row->product_id !== null ? (int) $row->product_id : null,
            'product_name' => $row->product_name,
            'size' => $row->size,
            'quantity' => (int) $row->quantity,
            'unit_price' => number_format((float) $row->unit_price, 2, '.', ''),
            'line_total' => number_format((float) $row->line_total, 2, '.', ''),
            'created_at' => $row->created_at,
            'updated_at' => $row->updated_at,
        ];
    }
}
