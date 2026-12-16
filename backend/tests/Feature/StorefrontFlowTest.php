<?php

namespace Tests\Feature;

use App\Models\ProductVariant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StorefrontFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cart_coupon_merge_checkout_and_order_tracking(): void
    {
        $this->seed();

        $guestHeaders = ['X-Cart-Token' => 'guest-uuid-12345'];

        // 1. Browse products & variants
        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonCount(6, 'products');

        $variant = ProductVariant::where('sku', 'APEX-HD-M-BLK')->firstOrFail();

        // 2. Guest adds variant to persistent cart
        $this->postJson('/api/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 2,
        ], $guestHeaders)
            ->assertOk()
            ->assertJsonPath('cart.items_count', 2)
            ->assertJsonPath('cart.subtotal_cents', 13600);

        // 3. Apply SAVE20 coupon (20% off $136 = $27.20 discount)
        $this->postJson('/api/cart/coupon', ['code' => 'SAVE20'], $guestHeaders)
            ->assertOk()
            ->assertJsonPath('cart.discount_cents', 2720)
            ->assertJsonPath('cart.shipping_cents', 0)
            ->assertJsonPath('cart.total_cents', 10880);

        // 4. Login merges guest cart into user account automatically
        $login = $this->postJson('/api/auth/login', [
            'email' => 'demo@velostore.dev',
            'password' => 'password123',
        ], $guestHeaders)->assertOk();

        $authHeaders = [
            'Authorization' => 'Bearer ' . $login->json('token'),
            'X-Cart-Token' => 'guest-uuid-12345',
        ];

        $this->getJson('/api/cart', $authHeaders)
            ->assertOk()
            ->assertJsonPath('cart.items_count', 2)
            ->assertJsonPath('cart.applied_coupon.code', 'SAVE20');

        // 5. Place checkout order
        $checkout = $this->postJson('/api/checkout', [
            'customer_name' => 'Deepak Giri',
            'customer_email' => 'demo@velostore.dev',
            'shipping_address' => '123 Developer Lane',
            'shipping_city' => 'Noida',
            'shipping_postal' => '201301',
            'shipping_country' => 'India',
        ], $authHeaders)
            ->assertCreated()
            ->assertJsonPath('order.status', 'confirmed')
            ->assertJsonPath('order.total_cents', 10880);

        $orderNumber = $checkout->json('order.order_number');

        // 6. Track order & advance fulfillment status
        $this->getJson("/api/orders/track/{$orderNumber}?email=demo@velostore.dev")
            ->assertOk()
            ->assertJsonPath('order.order_number', $orderNumber);

        $this->postJson("/api/orders/{$orderNumber}/advance-status")
            ->assertOk()
            ->assertJsonPath('order.status', 'packed');
    }
}
