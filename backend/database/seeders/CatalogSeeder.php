<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class CatalogSeeder extends Seeder
{
    /**
     * Seed brands, categories, and products from the exported frontend catalog JSON.
     */
    public function run(): void
    {
        $products = json_decode(File::get(database_path('data/products.json')), true, 512, JSON_THROW_ON_ERROR);
        $brandsMeta = json_decode(File::get(database_path('data/brands.json')), true, 512, JSON_THROW_ON_ERROR);

        $logoMap = [];
        foreach ($brandsMeta as $brand) {
            $logoMap[strtolower($brand['name'])] = $brand['img'] ?? null;
        }

        $brandModels = [];
        $categoryModels = [];

        foreach ($products as $item) {
            $brandName = $item['brand'];
            if (! isset($brandModels[$brandName])) {
                $brandModels[$brandName] = Brand::updateOrCreate(
                    ['name' => $brandName],
                    ['logo' => $logoMap[strtolower($brandName)] ?? null]
                );
            }

            $categoryName = $item['cat'];
            if (! isset($categoryModels[$categoryName])) {
                $categoryModels[$categoryName] = Category::firstOrCreate([
                    'name' => $categoryName,
                ]);
            }

            Product::updateOrCreate(
                [
                    'brand_id' => $brandModels[$brandName]->id,
                    'model' => $item['model'],
                ],
                [
                    'category_id' => $categoryModels[$categoryName]->id,
                    'audience' => $item['audience'],
                    'price' => $item['price'],
                    'rating' => $item['rating'] ?? null,
                    'reviews_count' => $item['reviews'] ?? 0,
                    'image' => $item['img'],
                ]
            );
        }
    }
}
