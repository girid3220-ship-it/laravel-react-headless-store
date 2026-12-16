<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Product::with('variants')->where('is_active', true);

        if ($cat = trim((string) $request->query('category', ''))) {
            if ($cat !== 'All') {
                $query->where('category', $cat);
            }
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        $products = $query->orderByDesc('is_featured')->orderBy('id')->get();
        $categories = Product::where('is_active', true)
            ->distinct()
            ->pluck('category')
            ->values();

        return response()->json([
            'products' => ProductResource::collection($products),
            'categories' => $categories,
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $product = Product::with('variants')
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        return response()->json([
            'product' => new ProductResource($product),
        ]);
    }
}
