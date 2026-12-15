<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CatalogController extends Controller
{
    public function brands(): JsonResponse
    {
        $rows = DB::select(
            'SELECT b.id, b.name, b.logo, b.created_at, b.updated_at, COUNT(p.id) AS products_count
             FROM brands b
             LEFT JOIN products p ON p.brand_id = b.id
             GROUP BY b.id, b.name, b.logo, b.created_at, b.updated_at
             ORDER BY b.name ASC'
        );

        $brands = array_map(static function (object $row): array {
            return [
                'id' => (int) $row->id,
                'name' => $row->name,
                'logo' => $row->logo,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
                'products_count' => (int) $row->products_count,
            ];
        }, $rows);

        return response()->json($brands);
    }

    public function categories(): JsonResponse
    {
        $rows = DB::select(
            'SELECT c.id, c.name, c.created_at, c.updated_at, COUNT(p.id) AS products_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id
             GROUP BY c.id, c.name, c.created_at, c.updated_at
             ORDER BY c.name ASC'
        );

        $categories = array_map(static function (object $row): array {
            return [
                'id' => (int) $row->id,
                'name' => $row->name,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
                'products_count' => (int) $row->products_count,
            ];
        }, $rows);

        return response()->json($categories);
    }

    public function products(Request $request): JsonResponse
    {
        $conditions = [];
        $bindings = [];

        if ($audience = $request->query('audience')) {
            if (in_array($audience, ['Men', 'Women'], true)) {
                $conditions[] = 'p.audience IN (?, ?)';
                $bindings[] = $audience;
                $bindings[] = 'Unisex';
            } else {
                $conditions[] = 'p.audience = ?';
                $bindings[] = $audience;
            }
        }

        if ($category = $request->query('category')) {
            $conditions[] = 'LOWER(c.name) = ?';
            $bindings[] = strtolower((string) $category);
        }

        if ($brand = $request->query('brand')) {
            $conditions[] = 'LOWER(b.name) = ?';
            $bindings[] = strtolower((string) $brand);
        }

        if ($search = $request->query('search')) {
            $term = '%'.strtolower(trim((string) $search)).'%';
            $conditions[] = '(LOWER(p.model) LIKE ? OR LOWER(b.name) LIKE ?)';
            $bindings[] = $term;
            $bindings[] = $term;
        }

        if ($request->filled('min_price')) {
            $conditions[] = 'p.price >= ?';
            $bindings[] = (float) $request->query('min_price');
        }

        if ($request->filled('max_price')) {
            $conditions[] = 'p.price <= ?';
            $bindings[] = (float) $request->query('max_price');
        }

        $whereSql = $conditions ? 'WHERE '.implode(' AND ', $conditions) : '';

        $orderBySql = match ($request->query('sort')) {
            'price_asc' => 'ORDER BY p.price ASC',
            'price_desc' => 'ORDER BY p.price DESC',
            'rating' => 'ORDER BY p.rating DESC, p.reviews_count DESC',
            'newest' => 'ORDER BY p.id DESC',
            default => 'ORDER BY p.id ASC',
        };

        $perPage = min(max((int) $request->integer('per_page', 12), 1), 100);
        $page = max((int) $request->integer('page', 1), 1);
        $offset = ($page - 1) * $perPage;

        $countRow = DB::selectOne(
            "SELECT COUNT(*) AS total
             FROM products p
             INNER JOIN brands b ON b.id = p.brand_id
             INNER JOIN categories c ON c.id = p.category_id
             {$whereSql}",
            $bindings
        );
        $total = (int) ($countRow->total ?? 0);
        $lastPage = max(1, (int) ceil($total / $perPage));

        $rows = DB::select(
            "SELECT p.id, p.brand_id, p.category_id, p.model, p.audience, p.price, p.rating, p.reviews_count, p.image,
                    p.created_at, p.updated_at,
                    b.name AS brand_name, b.logo AS brand_logo, b.created_at AS brand_created_at, b.updated_at AS brand_updated_at,
                    c.name AS category_name, c.created_at AS category_created_at, c.updated_at AS category_updated_at
             FROM products p
             INNER JOIN brands b ON b.id = p.brand_id
             INNER JOIN categories c ON c.id = p.category_id
             {$whereSql}
             {$orderBySql}
             LIMIT ? OFFSET ?",
            [...$bindings, $perPage, $offset]
        );

        $data = array_map(fn (object $row) => $this->formatProduct($row), $rows);

        return response()->json([
            'current_page' => $page,
            'data' => $data,
            'from' => count($data) > 0 ? $offset + 1 : null,
            'last_page' => $lastPage,
            'per_page' => $perPage,
            'to' => count($data) > 0 ? $offset + count($data) : null,
            'total' => $total,
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $row = DB::selectOne(
            'SELECT p.id, p.brand_id, p.category_id, p.model, p.audience, p.price, p.rating, p.reviews_count, p.image,
                    p.created_at, p.updated_at,
                    b.name AS brand_name, b.logo AS brand_logo, b.created_at AS brand_created_at, b.updated_at AS brand_updated_at,
                    c.name AS category_name, c.created_at AS category_created_at, c.updated_at AS category_updated_at
             FROM products p
             INNER JOIN brands b ON b.id = p.brand_id
             INNER JOIN categories c ON c.id = p.category_id
             WHERE p.id = ?
             LIMIT 1',
            [$id]
        );

        abort_if(! $row, 404, 'Product not found.');

        return response()->json($this->formatProduct($row));
    }

    private function formatProduct(object $row): array
    {
        return [
            'id' => (int) $row->id,
            'brand_id' => (int) $row->brand_id,
            'category_id' => (int) $row->category_id,
            'model' => $row->model,
            'audience' => $row->audience,
            'price' => number_format((float) $row->price, 2, '.', ''),
            'rating' => $row->rating !== null ? number_format((float) $row->rating, 1, '.', '') : null,
            'reviews_count' => (int) $row->reviews_count,
            'image' => $row->image,
            'created_at' => $row->created_at,
            'updated_at' => $row->updated_at,
            'brand' => [
                'id' => (int) $row->brand_id,
                'name' => $row->brand_name,
                'logo' => $row->brand_logo,
                'created_at' => $row->brand_created_at,
                'updated_at' => $row->brand_updated_at,
            ],
            'category' => [
                'id' => (int) $row->category_id,
                'name' => $row->category_name,
                'created_at' => $row->category_created_at,
                'updated_at' => $row->category_updated_at,
            ],
        ];
    }
}
