<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\ProductVariant;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function __construct(private readonly CartService $carts) {}

    public function show(Request $request): JsonResponse
    {
        $cart = $this->carts->resolveCart($request);
        return response()->json(['cart' => new CartResource($cart)]);
    }

    public function addItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:25'],
        ]);

        $qty = $validated['quantity'] ?? 1;
        $variant = ProductVariant::with('product')->findOrFail($validated['product_variant_id']);
        $cart = $this->carts->resolveCart($request);

        $item = CartItem::where('cart_id', $cart->id)
            ->where('product_variant_id', $variant->id)
            ->first();

        $desiredQty = ($item?->quantity ?? 0) + $qty;
        if ($desiredQty > $variant->stock) {
            return response()->json([
                'message' => "Only {$variant->stock} unit(s) available for {$variant->sku}.",
            ], 422);
        }

        if ($item) {
            $item->update(['quantity' => $desiredQty]);
        } else {
            CartItem::create([
                'cart_id' => $cart->id,
                'product_variant_id' => $variant->id,
                'quantity' => $desiredQty,
            ]);
        }

        $cart->load(['items.variant.product', 'coupon']);

        return response()->json([
            'message' => 'Added to cart.',
            'cart' => new CartResource($cart),
        ]);
    }

    public function updateItem(Request $request, int $itemId): JsonResponse
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:0', 'max:25'],
        ]);

        $cart = $this->carts->resolveCart($request);
        $item = CartItem::with('variant')
            ->where('cart_id', $cart->id)
            ->where('id', $itemId)
            ->firstOrFail();

        if ($validated['quantity'] === 0) {
            $item->delete();
        } else {
            if ($validated['quantity'] > $item->variant->stock) {
                return response()->json([
                    'message' => "Only {$item->variant->stock} unit(s) in stock.",
                ], 422);
            }
            $item->update(['quantity' => $validated['quantity']]);
        }

        $cart->load(['items.variant.product', 'coupon']);
        return response()->json(['cart' => new CartResource($cart)]);
    }

    public function removeItem(Request $request, int $itemId): JsonResponse
    {
        $cart = $this->carts->resolveCart($request);
        CartItem::where('cart_id', $cart->id)->where('id', $itemId)->delete();
        $cart->load(['items.variant.product', 'coupon']);

        return response()->json(['cart' => new CartResource($cart)]);
    }

    public function applyCoupon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40'],
        ]);

        $cart = $this->carts->resolveCart($request);
        $subtotal = $cart->items->sum(
            fn ($item) => $item->variant->unitPriceCents() * (int) $item->quantity
        );

        if ($subtotal === 0) {
            return response()->json(['message' => 'Add items to your cart before applying a coupon.'], 422);
        }

        $coupon = Coupon::where('code', strtoupper(trim($validated['code'])))->first();
        if (! $coupon) {
            return response()->json(['message' => 'Invalid coupon code.'], 422);
        }

        if ($error = $coupon->validateForSubtotal($subtotal)) {
            return response()->json(['message' => $error], 422);
        }

        $cart->update(['coupon_id' => $coupon->id]);
        $cart->load(['items.variant.product', 'coupon']);

        return response()->json([
            'message' => "Coupon {$coupon->code} applied!",
            'cart' => new CartResource($cart),
        ]);
    }

    public function removeCoupon(Request $request): JsonResponse
    {
        $cart = $this->carts->resolveCart($request);
        $cart->update(['coupon_id' => null]);
        $cart->load(['items.variant.product', 'coupon']);

        return response()->json([
            'message' => 'Coupon removed.',
            'cart' => new CartResource($cart),
        ]);
    }
}
