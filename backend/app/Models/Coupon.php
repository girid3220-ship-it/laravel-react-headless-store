<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'type',
        'value',
        'min_subtotal_cents',
        'max_uses',
        'uses_count',
        'expires_at',
        'is_active',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'is_active' => 'boolean',
    ];

    public function validateForSubtotal(int $subtotalCents): ?string
    {
        if (! $this->is_active) {
            return 'This coupon code is no longer active.';
        }
        if ($this->expires_at && $this->expires_at->isBefore(Carbon::now())) {
            return 'This coupon code has expired.';
        }
        if ($this->max_uses !== null && $this->uses_count >= $this->max_uses) {
            return 'This coupon has reached its maximum usage limit.';
        }
        if ($subtotalCents < $this->min_subtotal_cents) {
            $minDollars = number_format($this->min_subtotal_cents / 100, 2);
            return "Minimum cart subtotal of \${$minDollars} required for {$this->code}.";
        }

        return null;
    }

    public function calculateDiscountCents(int $subtotalCents): int
    {
        if ($this->validateForSubtotal($subtotalCents) !== null) {
            return 0;
        }

        if ($this->type === 'percent') {
            return (int) round($subtotalCents * (min(100, $this->value) / 100));
        }

        return min($subtotalCents, (int) $this->value);
    }
}
