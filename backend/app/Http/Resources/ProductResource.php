<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'category' => $this->category,
            'description' => $this->description,
            'base_price_cents' => (int) $this->base_price_cents,
            'currency' => $this->currency,
            'badge' => $this->badge,
            'accent_hex' => $this->accent_hex,
            'is_featured' => (bool) $this->is_featured,
            'variants' => ProductVariantResource::collection($this->whenLoaded('variants')),
        ];
    }
}
