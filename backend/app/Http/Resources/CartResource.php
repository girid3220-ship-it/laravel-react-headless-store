<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $items = $this->items->loadMissing('variant.product');
        $subtotal = $items->sum(fn ($item) => $item->variant->unitPriceCents() * (int) $item->quantity);

        $discount = 0;
        $appliedCoupon = null;
        if ($this->coupon && $subtotal > 0) {
            $discount = $this->coupon->calculateDiscountCents($subtotal);
            if ($discount > 0) {
                $appliedCoupon = [
                    'code' => $this->coupon->code,
                    'type' => $this->coupon->type,
                    'value' => (int) $this->coupon->value,
                ];
            }
        }

        // Free shipping over $100, else $8 flat shipping when cart has items
        $afterDiscount = max(0, $subtotal - $discount);
        $shipping = $subtotal === 0 ? 0 : ($afterDiscount >= 10000 ? 0 : 800);
        $total = $afterDiscount + $shipping;

        return [
            'id' => $this->id,
            'guest_token' => $this->guest_token,
            'items_count' => (int) $items->sum('quantity'),
            'items' => CartItemResource::collection($items),
            'applied_coupon' => $appliedCoupon,
            'subtotal_cents' => (int) $subtotal,
            'discount_cents' => (int) $discount,
            'shipping_cents' => (int) $shipping,
            'total_cents' => (int) $total,
            'currency' => 'USD',
        ];
    }
}
