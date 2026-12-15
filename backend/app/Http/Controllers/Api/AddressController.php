<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;

        $rows = DB::select(
            'SELECT id, user_id, recipient_name, phone, street, city, is_default, created_at, updated_at
             FROM addresses
             WHERE user_id = ?
             ORDER BY is_default DESC, id DESC',
            [$userId]
        );

        return response()->json(array_map(fn (object $row) => $this->formatAddress($row), $rows));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'street' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        $userId = (int) $request->attributes->get('auth_user')->id;
        $isDefault = ! empty($validated['is_default']) ? 1 : 0;
        $now = now()->toDateTimeString();

        $addressId = DB::transaction(function () use ($userId, $validated, $isDefault, $now): int {
            if ($isDefault) {
                DB::update('UPDATE addresses SET is_default = 0, updated_at = ? WHERE user_id = ?', [$now, $userId]);
            }

            DB::insert(
                'INSERT INTO addresses (user_id, recipient_name, phone, street, city, is_default, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    $userId,
                    $validated['recipient_name'],
                    $validated['phone'],
                    $validated['street'],
                    $validated['city'],
                    $isDefault,
                    $now,
                    $now,
                ]
            );

            return (int) DB::getPdo()->lastInsertId();
        });

        $row = DB::selectOne(
            'SELECT id, user_id, recipient_name, phone, street, city, is_default, created_at, updated_at
             FROM addresses WHERE id = ? LIMIT 1',
            [$addressId]
        );

        return response()->json($this->formatAddress($row), 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;
        $row = DB::selectOne(
            'SELECT id, user_id, recipient_name, phone, street, city, is_default, created_at, updated_at
             FROM addresses WHERE id = ? LIMIT 1',
            [$id]
        );

        abort_if(! $row, 404, 'Address not found.');
        abort_unless((int) $row->user_id === $userId, 403, 'Forbidden.');

        return response()->json($this->formatAddress($row));
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;
        $existing = DB::selectOne('SELECT * FROM addresses WHERE id = ? LIMIT 1', [$id]);

        abort_if(! $existing, 404, 'Address not found.');
        abort_unless((int) $existing->user_id === $userId, 403, 'Forbidden.');

        $validated = $request->validate([
            'recipient_name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['sometimes', 'required', 'string', 'max:30'],
            'street' => ['sometimes', 'required', 'string', 'max:255'],
            'city' => ['sometimes', 'required', 'string', 'max:255'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        $now = now()->toDateTimeString();
        $isDefault = array_key_exists('is_default', $validated)
            ? (! empty($validated['is_default']) ? 1 : 0)
            : (int) $existing->is_default;

        DB::transaction(function () use ($userId, $id, $existing, $validated, $isDefault, $now): void {
            if (! empty($validated['is_default'])) {
                DB::update(
                    'UPDATE addresses SET is_default = 0, updated_at = ? WHERE user_id = ? AND id != ?',
                    [$now, $userId, $id]
                );
            }

            DB::update(
                'UPDATE addresses
                 SET recipient_name = ?, phone = ?, street = ?, city = ?, is_default = ?, updated_at = ?
                 WHERE id = ?',
                [
                    $validated['recipient_name'] ?? $existing->recipient_name,
                    $validated['phone'] ?? $existing->phone,
                    $validated['street'] ?? $existing->street,
                    $validated['city'] ?? $existing->city,
                    $isDefault,
                    $now,
                    $id,
                ]
            );
        });

        $updated = DB::selectOne(
            'SELECT id, user_id, recipient_name, phone, street, city, is_default, created_at, updated_at
             FROM addresses WHERE id = ? LIMIT 1',
            [$id]
        );

        return response()->json($this->formatAddress($updated));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $userId = (int) $request->attributes->get('auth_user')->id;
        $existing = DB::selectOne('SELECT id, user_id FROM addresses WHERE id = ? LIMIT 1', [$id]);

        abort_if(! $existing, 404, 'Address not found.');
        abort_unless((int) $existing->user_id === $userId, 403, 'Forbidden.');

        DB::delete('DELETE FROM addresses WHERE id = ?', [$id]);

        return response()->json([
            'message' => 'Address deleted.',
        ]);
    }

    private function formatAddress(object $row): array
    {
        return [
            'id' => (int) $row->id,
            'user_id' => (int) $row->user_id,
            'recipient_name' => $row->recipient_name,
            'phone' => $row->phone,
            'street' => $row->street,
            'city' => $row->city,
            'is_default' => (bool) $row->is_default,
            'created_at' => $row->created_at,
            'updated_at' => $row->updated_at,
        ];
    }
}
