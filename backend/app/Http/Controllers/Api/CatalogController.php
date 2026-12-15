<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    public function brands(): JsonResponse
    {
        $brands = Brand::withCount('products')
            ->orderBy('name')
            ->get();

        return response()->json($brands);
    }

    public function categories(): JsonResponse
    {
        $categories = Category::withCount('products')
            ->orderBy('name')
            ->get();

        return response()->json($categories);
    }

    public function products(Request $request): JsonResponse
    {
        $query = Product::query()->with(['brand', 'category']);

        if ($audience = $request->query('audience')) {
            if (in_array($audience, ['Men', 'Women'], true)) {
                $query->whereIn('audience', [$audience, 'Unisex']);
            } else {
                $query->where('audience', $audience);
            }
        }

        if ($category = $request->query('category')) {
            $query->whereHas('category', function ($q) use ($category) {
                $q->whereRaw('LOWER(name) = ?', [strtolower($category)]);
            });
        }

        if ($brand = $request->query('brand')) {
            $query->whereHas('brand', function ($q) use ($brand) {
                $q->whereRaw('LOWER(name) = ?', [strtolower($brand)]);
            });
        }

        if ($search = $request->query('search')) {
            $term = '%'.strtolower(trim($search)).'%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(model) LIKE ?', [$term])
                    ->orWhereHas('brand', function ($brandQuery) use ($term) {
                        $brandQuery->whereRaw('LOWER(name) LIKE ?', [$term]);
                    });
            });
        }

        if ($request->filled('min_price')) {
            $query->where('price', '>=', (float) $request->query('min_price'));
        }

        if ($request->filled('max_price')) {
            $query->where('price', '<=', (float) $request->query('max_price'));
        }

        match ($request->query('sort')) {
            'price_asc' => $query->orderBy('price', 'asc'),
            'price_desc' => $query->orderBy('price', 'desc'),
            'rating' => $query->orderByDesc('rating')->orderByDesc('reviews_count'),
            'newest' => $query->orderByDesc('id'),
            default => $query->orderBy('id', 'asc'),
        };

        $perPage = min(max((int) $request->integer('per_page', 12), 1), 100);

        return response()->json($query->paginate($perPage));
    }

    public function show(Product $product): JsonResponse
    {
        $product->load(['brand', 'category']);

        return response()->json($product);
    }
}
