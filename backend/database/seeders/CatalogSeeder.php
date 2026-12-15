<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class CatalogSeeder extends Seeder
{
    /**
     * Seed brands, categories, and products using 100% raw SQL.
     */
    public function run(): void
    {
        $products = json_decode(File::get(database_path('data/products.json')), true, 512, JSON_THROW_ON_ERROR);
        $brandsMeta = json_decode(File::get(database_path('data/brands.json')), true, 512, JSON_THROW_ON_ERROR);

        $logoMap = [];
        foreach ($brandsMeta as $brand) {
            $logoMap[strtolower($brand['name'])] = $brand['img'] ?? null;
        }

        $now = now()->toDateTimeString();
        $brandIds = [];
        $categoryIds = [];

        foreach ($products as $item) {
            $brandName = $item['brand'];
            if (! isset($brandIds[$brandName])) {
                $logo = $logoMap[strtolower($brandName)] ?? null;
                $existingBrand = DB::selectOne('SELECT id FROM brands WHERE name = ? LIMIT 1', [$brandName]);

                if ($existingBrand) {
                    DB::update(
                        'UPDATE brands SET logo = ?, updated_at = ? WHERE id = ?',
                        [$logo, $now, $existingBrand->id]
                    );
                    $brandIds[$brandName] = (int) $existingBrand->id;
                } else {
                    DB::insert(
                        'INSERT INTO brands (name, logo, created_at, updated_at) VALUES (?, ?, ?, ?)',
                        [$brandName, $logo, $now, $now]
                    );
                    $brandIds[$brandName] = (int) DB::getPdo()->lastInsertId();
                }
            }

            $categoryName = $item['cat'];
            if (! isset($categoryIds[$categoryName])) {
                $existingCat = DB::selectOne('SELECT id FROM categories WHERE name = ? LIMIT 1', [$categoryName]);

                if ($existingCat) {
                    $categoryIds[$categoryName] = (int) $existingCat->id;
                } else {
                    DB::insert(
                        'INSERT INTO categories (name, created_at, updated_at) VALUES (?, ?, ?)',
                        [$categoryName, $now, $now]
                    );
                    $categoryIds[$categoryName] = (int) DB::getPdo()->lastInsertId();
                }
            }

            $brandId = $brandIds[$brandName];
            $categoryId = $categoryIds[$categoryName];
            $rating = $item['rating'] ?? null;
            $reviews = (int) ($item['reviews'] ?? 0);

            $existingProduct = DB::selectOne(
                'SELECT id FROM products WHERE brand_id = ? AND model = ? LIMIT 1',
                [$brandId, $item['model']]
            );

            if ($existingProduct) {
                DB::update(
                    'UPDATE products
                     SET category_id = ?, audience = ?, price = ?, rating = ?, reviews_count = ?, image = ?, updated_at = ?
                     WHERE id = ?',
                    [$categoryId, $item['audience'], $item['price'], $rating, $reviews, $item['img'], $now, $existingProduct->id]
                );
            } else {
                DB::insert(
                    'INSERT INTO products (brand_id, category_id, model, audience, price, rating, reviews_count, image, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [$brandId, $categoryId, $item['model'], $item['audience'], $item['price'], $rating, $reviews, $item['img'], $now, $now]
                );
            }
        }
    }
}
