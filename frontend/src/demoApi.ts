import type { Cart, CartItem, Order, Product, User } from "./types";

const USER: User = { id: 1, name: "Deepak Giri", email: "demo@velostore.dev" };

let products: Product[] = [
  {
    id: 1,
    name: "Aero Knit Running Sneakers",
    slug: "aero-knit-sneakers",
    category: "Footwear",
    description: "Lightweight breathable knit runners with responsive EVA midsole.",
    base_price_cents: 8900,
    currency: "USD",
    badge: "Best Seller",
    accent_hex: "#10b981",
    is_featured: true,
    variants: [
      { id: 11, sku: "VS-SHOE-M-BLK", size: "US 9", color_name: "Obsidian", color_hex: "#0f172a", price_delta_cents: 0, unit_price_cents: 8900, stock: 18 },
      { id: 12, sku: "VS-SHOE-L-EMR", size: "US 10", color_name: "Emerald", color_hex: "#10b981", price_delta_cents: 500, unit_price_cents: 9400, stock: 12 },
    ],
  },
  {
    id: 2,
    name: "Merino Tech Zip Hoodie",
    slug: "merino-tech-hoodie",
    category: "Apparel",
    description: "Thermoregulating merino-blend hoodie built for travel and studio comfort.",
    base_price_cents: 7400,
    currency: "USD",
    badge: "New Drop",
    accent_hex: "#06b6d4",
    is_featured: true,
    variants: [
      { id: 21, sku: "VS-HDY-M-SLT", size: "M", color_name: "Slate", color_hex: "#334155", price_delta_cents: 0, unit_price_cents: 7400, stock: 15 },
      { id: 22, sku: "VS-HDY-L-NVY", size: "L", color_name: "Midnight", color_hex: "#1e3a8a", price_delta_cents: 0, unit_price_cents: 7400, stock: 10 },
    ],
  },
  {
    id: 3,
    name: "Carbon Modular Backpack 22L",
    slug: "carbon-modular-backpack",
    category: "Carry Gear",
    description: "Water-resistant Cordura shell with padded 16-inch laptop sleeve.",
    base_price_cents: 11500,
    currency: "USD",
    badge: "Popular",
    accent_hex: "#f59e0b",
    is_featured: true,
    variants: [
      { id: 31, sku: "VS-BAG-22L-BLK", size: "22L", color_name: "Matte Black", color_hex: "#111827", price_delta_cents: 0, unit_price_cents: 11500, stock: 9 },
      { id: 32, sku: "VS-BAG-22L-OLV", size: "22L", color_name: "Olive", color_hex: "#3f6212", price_delta_cents: 400, unit_price_cents: 11900, stock: 7 },
    ],
  },
  {
    id: 4,
    name: "Titanium Insulated Flask",
    slug: "titanium-insulated-flask",
    category: "Accessories",
    description: "Vacuum-sealed matte bottle keeps drinks chilled for 24 hours.",
    base_price_cents: 3200,
    currency: "USD",
    badge: null,
    accent_hex: "#38bdf8",
    is_featured: false,
    variants: [
      { id: 41, sku: "VS-FLK-750-GRY", size: "750ml", color_name: "Graphite", color_hex: "#475569", price_delta_cents: 0, unit_price_cents: 3200, stock: 30 },
    ],
  },
];

let cartItems: CartItem[] = [];
let appliedCoupon: Cart["applied_coupon"] = null;
let orders: Order[] = [
  {
    id: 1,
    order_number: "VS-2026-1001",
    customer_name: "Deepak Giri",
    customer_email: "demo@velostore.dev",
    shipping_address: "HSR Layout Sector 2",
    shipping_city: "Bengaluru",
    shipping_postal: "560102",
    shipping_country: "India",
    coupon_code: "SAVE20",
    subtotal_cents: 8900,
    discount_cents: 1780,
    shipping_cents: 800,
    total_cents: 7920,
    currency: "USD",
    status: "shipped",
    tracking_code: "TRK-VELO-88412",
    placed_at: new Date(Date.now() - 86400000).toISOString(),
    items: [
      {
        id: 1,
        product_name: "Aero Knit Running Sneakers",
        sku: "VS-SHOE-M-BLK",
        variant_label: "US 9 / Obsidian",
        unit_price_cents: 8900,
        quantity: 1,
        line_total_cents: 8900,
      },
    ],
  },
];

function buildCart(): Cart {
  const subtotal = cartItems.reduce((s, i) => s + i.line_total_cents, 0);
  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === "percent") {
      discount = Math.round(subtotal * (appliedCoupon.value / 100));
    } else {
      discount = Math.min(subtotal, appliedCoupon.value * 100);
    }
  }
  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = afterDiscount === 0 || afterDiscount >= 10000 ? 0 : 800;
  return {
    id: 1,
    guest_token: "demo-guest-cart",
    items_count: cartItems.reduce((s, i) => s + i.quantity, 0),
    items: cartItems,
    applied_coupon: appliedCoupon,
    subtotal_cents: subtotal,
    discount_cents: discount,
    shipping_cents: shipping,
    total_cents: afterDiscount + shipping,
    currency: "USD",
  };
}

export async function handleDemoApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? (JSON.parse(String(options.body)) as Record<string, unknown>) : {};

  if (path === "/auth/login" || path === "/auth/register") return { user: USER, token: "velo-demo-token" } as T;
  if (path === "/auth/me") return { user: USER } as T;
  if (path === "/auth/logout") return { message: "Signed out." } as T;

  if (path === "/products") {
    return {
      products,
      categories: Array.from(new Set(products.map((p) => p.category))),
    } as T;
  }

  if (path === "/cart") return { cart: buildCart() } as T;

  if (path === "/cart/items" && method === "POST") {
    const variantId = Number(body.product_variant_id);
    const qty = Math.max(1, Number(body.quantity || 1));
    const prod = products.find((p) => p.variants.some((v) => v.id === variantId));
    const variant = prod?.variants.find((v) => v.id === variantId);
    if (!prod || !variant) throw new Error("Variant not found.");

    const existing = cartItems.find((i) => i.product_variant_id === variantId);
    if (existing) {
      const nextQty = Math.min(variant.stock, existing.quantity + qty);
      cartItems = cartItems.map((i) =>
        i.id === existing.id
          ? { ...i, quantity: nextQty, line_total_cents: nextQty * variant.unit_price_cents }
          : i
      );
    } else {
      cartItems = [
        ...cartItems,
        {
          id: Date.now(),
          product_variant_id: variant.id,
          product_id: prod.id,
          product_name: prod.name,
          product_slug: prod.slug,
          accent_hex: prod.accent_hex,
          sku: variant.sku,
          size: variant.size,
          color_name: variant.color_name,
          color_hex: variant.color_hex,
          stock: variant.stock,
          unit_price_cents: variant.unit_price_cents,
          quantity: qty,
          line_total_cents: qty * variant.unit_price_cents,
        },
      ];
    }
    return { cart: buildCart(), message: `Added ${prod.name} to cart.` } as T;
  }

  if (path.startsWith("/cart/items/") && method === "PATCH") {
    const id = Number(path.split("/").pop());
    const qty = Math.max(1, Number(body.quantity || 1));
    cartItems = cartItems.map((i) =>
      i.id === id ? { ...i, quantity: qty, line_total_cents: qty * i.unit_price_cents } : i
    );
    return { cart: buildCart() } as T;
  }

  if (path.startsWith("/cart/items/") && method === "DELETE") {
    const id = Number(path.split("/").pop());
    cartItems = cartItems.filter((i) => i.id !== id);
    return { cart: buildCart() } as T;
  }

  if (path === "/cart/coupon" && method === "POST") {
    const code = String(body.code || "").trim().toUpperCase();
    const sub = cartItems.reduce((s, i) => s + i.line_total_cents, 0);
    if (code === "SAVE20") {
      if (sub < 5000) throw new Error("SAVE20 requires a $50.00+ subtotal.");
      appliedCoupon = { code: "SAVE20", type: "percent", value: 20 };
    } else if (code === "FLAT15") {
      appliedCoupon = { code: "FLAT15", type: "fixed", value: 15 };
    } else if (code === "WELCOME10") {
      appliedCoupon = { code: "WELCOME10", type: "percent", value: 10 };
    } else {
      throw new Error("Invalid coupon code. Try SAVE20, FLAT15, or WELCOME10.");
    }
    return { cart: buildCart(), message: `Coupon ${code} applied.` } as T;
  }

  if (path === "/cart/coupon" && method === "DELETE") {
    appliedCoupon = null;
    return { cart: buildCart() } as T;
  }

  if (path === "/checkout" && method === "POST") {
    if (cartItems.length === 0) throw new Error("Cart is empty.");
    const cart = buildCart();
    const orderNum = `VS-2026-${1002 + orders.length}`;
    const newOrder: Order = {
      id: orders.length + 1,
      order_number: orderNum,
      customer_name: String(body.customer_name || "Guest Customer"),
      customer_email: String(body.customer_email || "demo@velostore.dev"),
      shipping_address: String(body.shipping_address || "100 Main St"),
      shipping_city: String(body.shipping_city || "Bengaluru"),
      shipping_postal: String(body.shipping_postal || "560001"),
      shipping_country: String(body.shipping_country || "India"),
      coupon_code: cart.applied_coupon?.code ?? null,
      subtotal_cents: cart.subtotal_cents,
      discount_cents: cart.discount_cents,
      shipping_cents: cart.shipping_cents,
      total_cents: cart.total_cents,
      currency: "USD",
      status: "confirmed",
      tracking_code: `TRK-VELO-${Math.floor(10000 + Math.random() * 89999)}`,
      placed_at: new Date().toISOString(),
      items: cart.items.map((ci, idx) => ({
        id: idx + 1,
        product_name: ci.product_name,
        sku: ci.sku,
        variant_label: `${ci.size} / ${ci.color_name}`,
        unit_price_cents: ci.unit_price_cents,
        quantity: ci.quantity,
        line_total_cents: ci.line_total_cents,
      })),
    };
    orders = [newOrder, ...orders];
    cartItems = [];
    appliedCoupon = null;
    return { order: newOrder, message: `Order ${newOrder.order_number} placed!` } as T;
  }

  if (path === "/orders") return { orders } as T;

  if (path.startsWith("/orders/track/")) {
    const rawNum = decodeURIComponent(path.replace("/orders/track/", "").split("?")[0]).toUpperCase();
    const found = orders.find((o) => o.order_number.toUpperCase() === rawNum);
    if (!found) throw new Error("Order not found.");
    return { order: found } as T;
  }

  if (path.endsWith("/advance-status") && method === "POST") {
    const orderNum = decodeURIComponent(path.split("/")[2] || "");
    const seq: Order["status"][] = ["confirmed", "packed", "shipped", "delivered"];
    let updatedOrder: Order | undefined;
    orders = orders.map((o) => {
      if (o.order_number !== orderNum) return o;
      const idx = seq.indexOf(o.status);
      updatedOrder = { ...o, status: seq[Math.min(seq.length - 1, idx + 1)] };
      return updatedOrder;
    });
    if (!updatedOrder) throw new Error("Order not found.");
    return { order: updatedOrder } as T;
  }

  return {} as T;
}
