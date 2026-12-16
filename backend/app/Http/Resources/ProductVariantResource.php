<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductVariantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'sku' => $this->sku,
            'size' => $this->size,
            'color_name' => $this->color_name,
            'color_hex' => $this->color_hex,
            'price_delta_cents' => (int) $this->price_delta_cents,
            'unit_price_cents' => $this->relationLoaded('product')
                ? $this->unitPriceCents()
                : (int) $this->price_delta_cents,
            'stock' => (int) $this->stock,
        ];
    }
}
