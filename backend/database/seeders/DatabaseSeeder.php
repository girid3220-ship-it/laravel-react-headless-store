<?php

namespace Database\Seeders;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $catalog = [
            [
                'name' => 'Apex Tech Hoodie',
                'slug' => 'apex-tech-hoodie',
                'category' => 'Apparel',
                'description' => 'Heavyweight 420gsm organic cotton hoodie engineered with hidden zip pockets and breathable side panels.',
                'base_price_cents' => 6800,
                'badge' => 'Best Seller',
                'accent_hex' => '#10b981',
                'is_featured' => true,
                'variants' => [
                    ['sku' => 'APEX-HD-S-BLK', 'size' => 'S', 'color_name' => 'Obsidian Black', 'color_hex' => '#111827', 'price_delta_cents' => 0, 'stock' => 14],
                    ['sku' => 'APEX-HD-M-BLK', 'size' => 'M', 'color_name' => 'Obsidian Black', 'color_hex' => '#111827', 'price_delta_cents' => 0, 'stock' => 20],
                    ['sku' => 'APEX-HD-L-EMR', 'size' => 'L', 'color_name' => 'Emerald Pine', 'color_hex' => '#065f46', 'price_delta_cents' => 400, 'stock' => 11],
                    ['sku' => 'APEX-HD-XL-SLT', 'size' => 'XL', 'color_name' => 'Slate Mist', 'color_hex' => '#475569', 'price_delta_cents' => 400, 'stock' => 7],
                ],
            ],
            [
                'name' => 'Kinetix Minimalist Sneakers',
                'slug' => 'kinetix-minimalist-sneakers',
                'category' => 'Footwear',
                'description' => 'Ultra-lightweight knit runner with responsive EVA cushioning and reinforced heel stabilizer.',
                'base_price_cents' => 11500,
                'badge' => 'New Drop',
                'accent_hex' => '#06b6d4',
                'is_featured' => true,
                'variants' => [
                    ['sku' => 'KIN-SN-41-WHT', 'size' => 'US 8', 'color_name' => 'Chalk White', 'color_hex' => '#e2e8f0', 'price_delta_cents' => 0, 'stock' => 9],
                    ['sku' => 'KIN-SN-42-BLK', 'size' => 'US 9', 'color_name' => 'Carbon Black', 'color_hex' => '#0f172a', 'price_delta_cents' => 0, 'stock' => 15],
                    ['sku' => 'KIN-SN-43-CYN', 'size' => 'US 10', 'color_name' => 'Arctic Cyan', 'color_hex' => '#0891b2', 'price_delta_cents' => 500, 'stock' => 6],
                ],
            ],
            [
                'name' => 'Nomad Modular Backpack',
                'slug' => 'nomad-modular-backpack',
                'category' => 'Accessories',
                'description' => 'Weatherproof ballistic nylon 22L commuter pack with padded 16-inch laptop sleeve and quick-access tech organizer.',
                'base_price_cents' => 8900,
                'badge' => 'Waterproof',
                'accent_hex' => '#6366f1',
                'is_featured' => true,
                'variants' => [
                    ['sku' => 'NOM-BP-22L-BLK', 'size' => '22L', 'color_name' => 'Stealth Black', 'color_hex' => '#1e293b', 'price_delta_cents' => 0, 'stock' => 18],
                    ['sku' => 'NOM-BP-28L-IND', 'size' => '28L', 'color_name' => 'Deep Indigo', 'color_hex' => '#3730a3', 'price_delta_cents' => 1200, 'stock' => 8],
                ],
            ],
            [
                'name' => 'Studio Wireless Desk Mat',
                'slug' => 'studio-wireless-desk-mat',
                'category' => 'Workspace',
                'description' => 'Vegan leather acoustic desk mat with integrated 15W Qi magnetic fast-charging zone for phone & earbuds.',
                'base_price_cents' => 5400,
                'badge' => '15W Qi',
                'accent_hex' => '#f59e0b',
                'is_featured' => false,
                'variants' => [
                    ['sku' => 'STD-DM-M-CHR', 'size' => 'Medium', 'color_name' => 'Charcoal', 'color_hex' => '#334155', 'price_delta_cents' => 0, 'stock' => 25],
                    ['sku' => 'STD-DM-L-TAN', 'size' => 'Large', 'color_name' => 'Saddle Tan', 'color_hex' => '#b45309', 'price_delta_cents' => 1000, 'stock' => 12],
                ],
            ],
            [
                'name' => 'Aero Merino Crewneck Tee',
                'slug' => 'aero-merino-crewneck-tee',
                'category' => 'Apparel',
                'description' => 'Temperature-regulating merino blend everyday tee designed for all-day comfort and travel.',
                'base_price_cents' => 4200,
                'badge' => 'Merino',
                'accent_hex' => '#ec4899',
                'is_featured' => false,
                'variants' => [
                    ['sku' => 'AER-TE-S-ASH', 'size' => 'S', 'color_name' => 'Ash Grey', 'color_hex' => '#64748b', 'price_delta_cents' => 0, 'stock' => 22],
                    ['sku' => 'AER-TE-M-NVY', 'size' => 'M', 'color_name' => 'Midnight Navy', 'color_hex' => '#1e3a8a', 'price_delta_cents' => 0, 'stock' => 19],
                    ['sku' => 'AER-TE-L-BLK', 'size' => 'L', 'color_name' => 'Jet Black', 'color_hex' => '#09090b', 'price_delta_cents' => 0, 'stock' => 16],
                ],
            ],
            [
                'name' => 'Chrono Titanium Bottle',
                'slug' => 'chrono-titanium-bottle',
                'category' => 'Accessories',
                'description' => 'Double-wall vacuum-insulated 750ml bottle keeping drinks cold for 24h with leak-proof magnetic cap.',
                'base_price_cents' => 3600,
                'badge' => 'Eco',
                'accent_hex' => '#14b8a6',
                'is_featured' => false,
                'variants' => [
                    ['sku' => 'CHR-BT-750-SLV', 'size' => '750ml', 'color_name' => 'Brushed Titanium', 'color_hex' => '#94a3b8', 'price_delta_cents' => 0, 'stock' => 30],
                    ['sku' => 'CHR-BT-1L-BLK', 'size' => '1000ml', 'color_name' => 'Matte Obsidian', 'color_hex' => '#18181b', 'price_delta_cents' => 600, 'stock' => 14],
                ],
            ],
        ];

        foreach ($catalog as $entry) {
            $variants = $entry['variants'];
            unset($entry['variants']);

            $product = Product::updateOrCreate(['slug' => $entry['slug']], $entry);
            foreach ($variants as $v) {
                ProductVariant::updateOrCreate(
                    ['sku' => $v['sku']],
                    array_merge($v, ['product_id' => $product->id])
                );
            }
        }

        Coupon::updateOrCreate(
            ['code' => 'SAVE20'],
            [
                'type' => 'percent',
                'value' => 20,
                'min_subtotal_cents' => 5000,
                'max_uses' => 500,
                'is_active' => true,
            ]
        );

        Coupon::updateOrCreate(
            ['code' => 'FLAT15'],
            [
                'type' => 'fixed',
                'value' => 1500,
                'min_subtotal_cents' => 4000,
                'max_uses' => 500,
                'is_active' => true,
            ]
        );

        Coupon::updateOrCreate(
            ['code' => 'WELCOME10'],
            [
                'type' => 'percent',
                'value' => 10,
                'min_subtotal_cents' => 0,
                'max_uses' => null,
                'is_active' => true,
            ]
        );

        $demo = User::updateOrCreate(
            ['email' => 'demo@velostore.dev'],
            [
                'name' => 'Deepak Giri (Demo)',
                'password' => Hash::make('password123'),
            ]
        );

        if (! Order::where('order_number', 'ORD-2026-1001')->exists()) {
            $variant = ProductVariant::with('product')->where('sku', 'APEX-HD-M-BLK')->first();
            if ($variant) {
                $subtotal = $variant->unitPriceCents();
                $discount = (int) round($subtotal * 0.20);
                $shipping = 800;
                $total = ($subtotal - $discount) + $shipping;

                $order = Order::create([
                    'user_id' => $demo->id,
                    'order_number' => 'ORD-2026-1001',
                    'customer_name' => $demo->name,
                    'customer_email' => $demo->email,
                    'shipping_address' => 'Sector 62, Tech Park Road',
                    'shipping_city' => 'Noida',
                    'shipping_postal' => '201301',
                    'shipping_country' => 'India',
                    'coupon_code' => 'SAVE20',
                    'subtotal_cents' => $subtotal,
                    'discount_cents' => $discount,
                    'shipping_cents' => $shipping,
                    'total_cents' => $total,
                    'currency' => 'USD',
                    'status' => 'shipped',
                    'tracking_code' => 'TRK-VELO894210',
                    'placed_at' => Carbon::now()->subDays(2),
                ]);

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_variant_id' => $variant->id,
                    'product_name' => $variant->product->name,
                    'sku' => $variant->sku,
                    'variant_label' => "{$variant->size} / {$variant->color_name}",
                    'unit_price_cents' => $subtotal,
                    'quantity' => 1,
                    'line_total_cents' => $subtotal,
                ]);
            }
        }
    }
}
