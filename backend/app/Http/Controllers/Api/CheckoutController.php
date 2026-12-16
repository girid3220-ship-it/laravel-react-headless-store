<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\OrderItem;
use App\Services\CartService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CheckoutController extends Controller
{
    public function __construct(private readonly CartService $carts) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'min:2', 'max:120'],
            'customer_email' => ['required', 'email', 'max:190'],
            'shipping_address' => ['required', 'string', 'min:5', 'max:255'],
            'shipping_city' => ['required', 'string', 'min:2', 'max:100'],
            'shipping_postal' => ['required', 'string', 'min:3', 'max:32'],
            'shipping_country' => ['nullable', 'string', 'max:80'],
        ]);

        $cart = $this->carts->resolveCart($request);
        if ($cart->items->isEmpty()) {
            return response()->json(['message' => 'Your cart is empty.'], 422);
        }

        try {
            $order = DB::transaction(function () use ($request, $cart, $validated) {
                $subtotal = 0;

                foreach ($cart->items as $item) {
                    $variant = $item->variant()->lockForUpdate()->with('product')->first();
                    if (! $variant || $variant->stock < $item->quantity) {
                        throw new \RuntimeException(
                            "Insufficient stock for {$item->variant->product->name} ({$item->variant->sku})."
                        );
                    }
                    $subtotal += $variant->unitPriceCents() * (int) $item->quantity;
                }

                $discount = 0;
                $couponCode = null;
                if ($cart->coupon) {
                    $discount = $cart->coupon->calculateDiscountCents($subtotal);
                    if ($discount > 0) {
                        $couponCode = $cart->coupon->code;
                        $cart->coupon->increment('uses_count');
                    }
                }

                $afterDiscount = max(0, $subtotal - $discount);
                $shipping = $afterDiscount >= 10000 ? 0 : 800;
                $total = $afterDiscount + $shipping;

                $orderNumber = sprintf('ORD-%s-%04d', date('Y'), Order::count() + 1001);

                $order = Order::create([
                    'user_id' => $request->user('sanctum')?->id,
                    'order_number' => $orderNumber,
                    'customer_name' => $validated['customer_name'],
                    'customer_email' => strtolower($validated['customer_email']),
                    'shipping_address' => $validated['shipping_address'],
                    'shipping_city' => $validated['shipping_city'],
                    'shipping_postal' => $validated['shipping_postal'],
                    'shipping_country' => $validated['shipping_country'] ?? 'India',
                    'coupon_code' => $couponCode,
                    'subtotal_cents' => $subtotal,
                    'discount_cents' => $discount,
                    'shipping_cents' => $shipping,
                    'total_cents' => $total,
                    'currency' => 'USD',
                    'status' => 'confirmed',
                    'tracking_code' => 'TRK-' . strtoupper(Str::random(10)),
                    'placed_at' => Carbon::now(),
                ]);

                foreach ($cart->items as $item) {
                    $variant = $item->variant;
                    $unitPrice = $variant->unitPriceCents();

                    OrderItem::create([
                        'order_id' => $order->id,
                        'product_variant_id' => $variant->id,
                        'product_name' => $variant->product->name,
                        'sku' => $variant->sku,
                        'variant_label' => "{$variant->size} / {$variant->color_name}",
                        'unit_price_cents' => $unitPrice,
                        'quantity' => $item->quantity,
                        'line_total_cents' => $unitPrice * (int) $item->quantity,
                    ]);

                    $variant->decrement('stock', $item->quantity);
                }

                $cart->items()->delete();
                $cart->update(['coupon_id' => null]);

                return $order->load('items');
            });

            return response()->json([
                'message' => "Order {$order->order_number} placed successfully!",
                'order' => new OrderResource($order),
            ], 201);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
