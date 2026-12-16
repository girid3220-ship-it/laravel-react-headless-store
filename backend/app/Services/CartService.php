<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CartService
{
    public function resolveCart(Request $request): Cart
    {
        $user = $request->user('sanctum');
        $guestToken = $this->extractGuestToken($request);

        if ($user) {
            if ($guestToken) {
                $this->mergeGuestCartIntoUser($guestToken, $user);
            }

            return Cart::firstOrCreate(
                ['user_id' => $user->id],
                ['guest_token' => $guestToken]
            )->load(['items.variant.product', 'coupon']);
        }

        if (! $guestToken) {
            $guestToken = (string) Str::uuid();
        }

        return Cart::firstOrCreate(
            ['guest_token' => $guestToken, 'user_id' => null]
        )->load(['items.variant.product', 'coupon']);
    }

    public function mergeGuestCartIntoUser(string $guestToken, User $user): void
    {
        $guestCart = Cart::with('items')
            ->where('guest_token', $guestToken)
            ->whereNull('user_id')
            ->first();

        if (! $guestCart) {
            return;
        }

        $userCart = Cart::firstOrCreate(['user_id' => $user->id]);

        foreach ($guestCart->items as $guestItem) {
            $existing = CartItem::where('cart_id', $userCart->id)
                ->where('product_variant_id', $guestItem->product_variant_id)
                ->first();

            if ($existing) {
                $existing->update([
                    'quantity' => $existing->quantity + $guestItem->quantity,
                ]);
            } else {
                CartItem::create([
                    'cart_id' => $userCart->id,
                    'product_variant_id' => $guestItem->product_variant_id,
                    'quantity' => $guestItem->quantity,
                ]);
            }
        }

        if (! $userCart->coupon_id && $guestCart->coupon_id) {
            $userCart->update(['coupon_id' => $guestCart->coupon_id]);
        }

        $guestCart->delete();
    }

    public function extractGuestToken(Request $request): ?string
    {
        $token = trim((string) $request->header('X-Cart-Token', ''));
        return $token !== '' ? substr($token, 0, 80) : null;
    }
}
