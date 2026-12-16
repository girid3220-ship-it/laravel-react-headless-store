<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $variant = $this->variant;
        $product = $variant->product;
        $unitPrice = $variant->unitPriceCents();

        return [
            'id' => $this->id,
            'product_variant_id' => $variant->id,
            'product_id' => $product->id,
            'product_name' => $product->name,
            'product_slug' => $product->slug,
            'accent_hex' => $product->accent_hex,
            'sku' => $variant->sku,
            'size' => $variant->size,
            'color_name' => $variant->color_name,
            'color_hex' => $variant->color_hex,
            'stock' => (int) $variant->stock,
            'unit_price_cents' => $unitPrice,
            'quantity' => (int) $this->quantity,
            'line_total_cents' => $unitPrice * (int) $this->quantity,
        ];
    }
}
