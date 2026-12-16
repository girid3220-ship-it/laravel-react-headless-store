export interface User {
  id: number;
  name: string;
  email: string;
}

export interface ProductVariant {
  id: number;
  sku: string;
  size: string;
  color_name: string;
  color_hex: string;
  price_delta_cents: number;
  unit_price_cents: number;
  stock: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string;
  base_price_cents: number;
  currency: string;
  badge: string | null;
  accent_hex: string;
  is_featured: boolean;
  variants: ProductVariant[];
}

export interface CartItem {
  id: number;
  product_variant_id: number;
  product_id: number;
  product_name: string;
  product_slug: string;
  accent_hex: string;
  sku: string;
  size: string;
  color_name: string;
  color_hex: string;
  stock: number;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
}

export interface Cart {
  id: number;
  guest_token: string | null;
  items_count: number;
  items: CartItem[];
  applied_coupon: {
    code: string;
    type: "percent" | "fixed";
    value: number;
  } | null;
  subtotal_cents: number;
  discount_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
}

export interface OrderItem {
  id: number;
  product_name: string;
  sku: string;
  variant_label: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  shipping_city: string;
  shipping_postal: string;
  shipping_country: string;
  coupon_code: string | null;
  subtotal_cents: number;
  discount_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
  status: "confirmed" | "packed" | "shipped" | "delivered";
  tracking_code: string;
  placed_at: string;
  items: OrderItem[];
}
