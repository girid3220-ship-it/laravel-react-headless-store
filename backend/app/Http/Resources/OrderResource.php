<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'customer_name' => $this->customer_name,
            'customer_email' => $this->customer_email,
            'shipping_address' => $this->shipping_address,
            'shipping_city' => $this->shipping_city,
            'shipping_postal' => $this->shipping_postal,
            'shipping_country' => $this->shipping_country,
            'coupon_code' => $this->coupon_code,
            'subtotal_cents' => (int) $this->subtotal_cents,
            'discount_cents' => (int) $this->discount_cents,
            'shipping_cents' => (int) $this->shipping_cents,
            'total_cents' => (int) $this->total_cents,
            'currency' => $this->currency,
            'status' => $this->status,
            'tracking_code' => $this->tracking_code,
            'placed_at' => $this->placed_at?->toIso8601String(),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item) => [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'sku' => $item->sku,
                'variant_label' => $item->variant_label,
                'unit_price_cents' => (int) $item->unit_price_cents,
                'quantity' => (int) $item->quantity,
                'line_total_cents' => (int) $item->line_total_cents,
            ])),
        ];
    }
}
