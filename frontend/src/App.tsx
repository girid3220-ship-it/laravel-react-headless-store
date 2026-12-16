import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  LogOut,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  User as UserIcon,
  X,
} from "lucide-react";
import { apiFetch, getAuthToken, setAuthToken } from "./api";
import type { Cart, Order, Product, ProductVariant, User } from "./types";

function money(cents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    cents / 100
  );
}

type ViewTab = "shop" | "checkout" | "track" | "orders";

const ORDER_STEPS: { key: Order["status"]; label: string }[] = [
  { key: "confirmed", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export default function App() {
  const [view, setView] = useState<ViewTab>("shop");
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Selected variant per product id
  const [selectedVariants, setSelectedVariants] = useState<Record<number, number>>({});
  const [couponInput, setCouponInput] = useState("");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Auth modal
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "demo@velostore.dev",
    password: "password123",
  });

  // Checkout form
  const [checkoutForm, setCheckoutForm] = useState({
    customer_name: "",
    customer_email: "",
    shipping_address: "",
    shipping_city: "",
    shipping_postal: "",
    shipping_country: "India",
  });
  const [placingOrder, setPlacingOrder] = useState(false);

  // Order tracking & history
  const [trackNumber, setTrackNumber] = useState("ORD-2026-1001");
  const [trackEmail, setTrackEmail] = useState("demo@velostore.dev");
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [myOrders, setMyOrders] = useState<Order[]>([]);

  const notify = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const refreshCart = useCallback(async () => {
    const res = await apiFetch<{ cart: Cart }>("/cart");
    setCart(res.cart);
  }, []);

  const refreshCatalog = useCallback(async () => {
    const res = await apiFetch<{ products: Product[]; categories: string[] }>(
      "/products"
    );
    setProducts(res.products);
    setCategories(["All", ...res.categories]);
    setSelectedVariants((prev) => {
      const next = { ...prev };
      for (const p of res.products) {
        if (!next[p.id] && p.variants.length > 0) {
          next[p.id] = p.variants[0].id;
        }
      }
      return next;
    });
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!getAuthToken()) return;
    const res = await apiFetch<{ orders: Order[] }>("/orders");
    setMyOrders(res.orders);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        await Promise.all([refreshCatalog(), refreshCart()]);
        if (getAuthToken()) {
          try {
            const me = await apiFetch<{ user: User }>("/auth/me");
            setUser(me.user);
            setCheckoutForm((f) => ({
              ...f,
              customer_name: me.user.name,
              customer_email: me.user.email,
            }));
            await refreshOrders();
          } catch {
            setAuthToken(null);
          }
        }
      } catch (err) {
        notify("err", err instanceof Error ? err.message : "Failed to load store");
      }
    }
    init();
  }, [notify, refreshCatalog, refreshCart, refreshOrders]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = selectedCategory === "All" || p.category === selectedCategory;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, selectedCategory, search]);

  function getActiveVariant(product: Product): ProductVariant | undefined {
    const id = selectedVariants[product.id];
    return product.variants.find((v) => v.id === id) || product.variants[0];
  }

  async function handleAddToCart(variant: ProductVariant) {
    try {
      const res = await apiFetch<{ cart: Cart; message: string }>("/cart/items", {
        method: "POST",
        body: JSON.stringify({ product_variant_id: variant.id, quantity: 1 }),
      });
      setCart(res.cart);
      setCartOpen(true);
      notify("ok", `Added ${variant.sku} to cart.`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not add item");
    }
  }

  async function handleUpdateQty(itemId: number, qty: number) {
    try {
      const res = await apiFetch<{ cart: Cart }>(`/cart/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity: qty }),
      });
      setCart(res.cart);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to update quantity");
    }
  }

  async function handleRemoveItem(itemId: number) {
    try {
      const res = await apiFetch<{ cart: Cart }>(`/cart/items/${itemId}`, {
        method: "DELETE",
      });
      setCart(res.cart);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to remove item");
    }
  }

  async function handleApplyCoupon(codeOverride?: string) {
    const code = (codeOverride ?? couponInput).trim();
    if (!code) return;
    try {
      const res = await apiFetch<{ cart: Cart; message: string }>("/cart/coupon", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setCart(res.cart);
      setCouponInput("");
      notify("ok", res.message);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Invalid coupon");
    }
  }

  async function handleRemoveCoupon() {
    try {
      const res = await apiFetch<{ cart: Cart }>("/cart/coupon", { method: "DELETE" });
      setCart(res.cart);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not remove coupon");
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const res = await apiFetch<{ user: User; token: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify(authForm),
      });
      setAuthToken(res.token);
      setUser(res.user);
      setAuthModalOpen(false);
      setCheckoutForm((f) => ({
        ...f,
        customer_name: res.user.name,
        customer_email: res.user.email,
      }));
      await Promise.all([refreshCart(), refreshOrders()]);
      notify("ok", `Signed in as ${res.user.name} (guest cart merged).`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Authentication failed");
    }
  }

  async function handleLogout() {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setMyOrders([]);
    await refreshCart();
    if (view === "orders") setView("shop");
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPlacingOrder(true);
    try {
      const res = await apiFetch<{ order: Order; message: string }>("/checkout", {
        method: "POST",
        body: JSON.stringify(checkoutForm),
      });
      setTrackedOrder(res.order);
      setTrackNumber(res.order.order_number);
      setTrackEmail(res.order.customer_email);
      await Promise.all([refreshCart(), refreshCatalog(), refreshOrders()]);
      setView("track");
      notify("ok", res.message);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setPlacingOrder(false);
    }
  }

  async function handleTrackOrder(e?: React.FormEvent) {
    if (e) e.preventDefault();
    try {
      const q = trackEmail.trim()
        ? `?email=${encodeURIComponent(trackEmail.trim())}`
        : "";
      const res = await apiFetch<{ order: Order }>(
        `/orders/track/${encodeURIComponent(trackNumber.trim())}${q}`
      );
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackedOrder(null);
      notify("err", err instanceof Error ? err.message : "Order not found");
    }
  }

  async function handleAdvanceOrderStatus(orderNumber: string) {
    try {
      const res = await apiFetch<{ order: Order }>(
        `/orders/${encodeURIComponent(orderNumber)}/advance-status`,
        { method: "POST" }
      );
      setTrackedOrder(res.order);
      await refreshOrders();
      notify("ok", `Order ${orderNumber} updated to ${res.order.status.toUpperCase()}.`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not advance status");
    }
  }

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060911]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => setView("shop")}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm font-extrabold text-white">
                VeloStore
              </span>
              <span className="block text-[11px] font-mono text-slate-400">
                Headless Laravel + React
              </span>
            </div>
          </button>

          <nav className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setView("shop")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                view === "shop"
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Store
            </button>
            <button
              type="button"
              onClick={() => {
                setView("track");
                if (!trackedOrder) handleTrackOrder();
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                view === "track"
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Track Order
            </button>
            {user && (
              <button
                type="button"
                onClick={() => setView("orders")}
                className={`hidden rounded-lg px-3 py-1.5 text-xs font-semibold sm:inline-block ${
                  view === "orders"
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                My Orders
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                title={`Signed in as ${user.email}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{user.name.split(" ")[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                <UserIcon className="h-3.5 w-3.5" />
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Cart</span>
              <span className="rounded-full bg-slate-950/20 px-1.5 py-0.5 font-mono text-[10px]">
                {cart?.items_count ?? 0}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {toast && (
          <div
            className={`mb-6 rounded-xl border px-4 py-3 text-xs font-semibold ${
              toast.type === "ok"
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/35 bg-red-500/10 text-red-300"
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* ==================== STOREFRONT VIEW ==================== */}
        {view === "shop" && (
          <div className="space-y-8">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-gradient-to-r from-emerald-500/10 via-white/[0.03] to-cyan-500/10 p-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Headless API Resources • Guest &amp; User Cart Sync
                </p>
                <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                  Curated Tech Apparel &amp; Gear
                </h1>
                <p className="mt-1 text-xs text-slate-300">
                  Try coupon codes{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-emerald-300">
                    SAVE20
                  </code>{" "}
                  (20% off \$50+),{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-emerald-300">
                    FLAT15
                  </code>{" "}
                  (\$15 off), or{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-emerald-300">
                    WELCOME10
                  </code>
                  . Free shipping over \$100.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products..."
                  className="w-full rounded-xl border border-white/10 bg-[#060911] py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    selectedCategory === cat
                      ? "bg-emerald-500 text-slate-950"
                      : "border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const activeVariant = getActiveVariant(product);
                const sizes = Array.from(
                  new Set(product.variants.map((v) => v.size))
                );

                return (
                  <article
                    key={product.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]"
                  >
                    <div>
                      {/* Visual Header */}
                      <div
                        className="relative flex h-36 items-end justify-between border-b border-white/10 p-5"
                        style={{
                          background: `linear-gradient(135deg, ${product.accent_hex}2e 0%, rgba(15,23,42,0.9) 100%)`,
                        }}
                      >
                        <span className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-[11px] text-slate-200">
                          {product.category}
                        </span>
                        {product.badge && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-slate-950">
                            <Sparkles className="h-3 w-3" /> {product.badge}
                          </span>
                        )}
                      </div>

                      <div className="p-5">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-lg font-bold text-white">
                            {product.name}
                          </h2>
                          <span className="font-mono text-base font-extrabold text-emerald-400">
                            {money(
                              activeVariant?.unit_price_cents ??
                                product.base_price_cents,
                              product.currency
                            )}
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                          {product.description}
                        </p>

                        {/* Variant Pickers */}
                        <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                          <div>
                            <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                              <span>Select Size / Option</span>
                              {activeVariant && (
                                <span className="font-mono text-slate-500">
                                  SKU: {activeVariant.sku} • {activeVariant.stock} left
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {sizes.map((size) => {
                                const match = product.variants.find(
                                  (v) => v.size === size
                                );
                                const isSel = activeVariant?.size === size;
                                return (
                                  <button
                                    key={size}
                                    type="button"
                                    onClick={() =>
                                      match &&
                                      setSelectedVariants((prev) => ({
                                        ...prev,
                                        [product.id]: match.id,
                                      }))
                                    }
                                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                                      isSel
                                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                                        : "border-white/10 bg-[#060911] text-slate-300 hover:border-white/25"
                                    }`}
                                  >
                                    {size}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-slate-400">Color:</span>
                            <div className="flex items-center gap-1.5">
                              {product.variants.map((v) => (
                                <button
                                  key={v.id}
                                  type="button"
                                  title={`${v.size} / ${v.color_name}`}
                                  onClick={() =>
                                    setSelectedVariants((prev) => ({
                                      ...prev,
                                      [product.id]: v.id,
                                    }))
                                  }
                                  className={`h-5 w-5 rounded-full border-2 transition ${
                                    activeVariant?.id === v.id
                                      ? "scale-110 border-emerald-400"
                                      : "border-white/20"
                                  }`}
                                  style={{ backgroundColor: v.color_hex }}
                                />
                              ))}
                              {activeVariant && (
                                <span className="ml-1 text-xs text-slate-300">
                                  {activeVariant.color_name}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-white/10 p-4">
                      <button
                        type="button"
                        disabled={!activeVariant || activeVariant.stock < 1}
                        onClick={() => activeVariant && handleAddToCart(activeVariant)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                      >
                        <ShoppingCart className="h-4 w-4" />
                        {activeVariant && activeVariant.stock > 0
                          ? "Add Variant to Cart"
                          : "Out of Stock"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== CHECKOUT VIEW ==================== */}
        {view === "checkout" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleCheckoutSubmit}
              className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.025] p-6 lg:col-span-7"
            >
              <h2 className="text-xl font-extrabold text-white">
                Shipping &amp; Checkout
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={checkoutForm.customer_name}
                    onChange={(e) =>
                      setCheckoutForm({ ...checkoutForm, customer_name: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={checkoutForm.customer_email}
                    onChange={(e) =>
                      setCheckoutForm({ ...checkoutForm, customer_email: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={checkoutForm.shipping_address}
                  onChange={(e) =>
                    setCheckoutForm({
                      ...checkoutForm,
                      shipping_address: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">City *</label>
                  <input
                    type="text"
                    required
                    value={checkoutForm.shipping_city}
                    onChange={(e) =>
                      setCheckoutForm({ ...checkoutForm, shipping_city: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={checkoutForm.shipping_postal}
                    onChange={(e) =>
                      setCheckoutForm({
                        ...checkoutForm,
                        shipping_postal: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Country</label>
                  <input
                    type="text"
                    value={checkoutForm.shipping_country}
                    onChange={(e) =>
                      setCheckoutForm({
                        ...checkoutForm,
                        shipping_country: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={placingOrder || !cart || cart.items.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {placingOrder
                  ? "Placing Order..."
                  : `Place Order (${money(cart?.total_cents ?? 0)})`}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 lg:col-span-5">
              <h3 className="text-base font-bold text-white">Order Summary</h3>
              <div className="mt-4 space-y-3">
                {cart?.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">
                        {item.product_name} × {item.quantity}
                      </p>
                      <p className="text-slate-400">
                        {item.size} / {item.color_name}
                      </p>
                    </div>
                    <span className="font-mono text-white">
                      {money(item.line_total_cents)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal</span>
                  <span>{money(cart?.subtotal_cents ?? 0)}</span>
                </div>
                {(cart?.discount_cents ?? 0) > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount ({cart?.applied_coupon?.code})</span>
                    <span>-{money(cart?.discount_cents ?? 0)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-400">
                  <span>Shipping</span>
                  <span>
                    {(cart?.shipping_cents ?? 0) === 0
                      ? "Free"
                      : money(cart?.shipping_cents ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-extrabold text-white">
                  <span>Total</span>
                  <span>{money(cart?.total_cents ?? 0)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ORDER TRACKING VIEW ==================== */}
        {view === "track" && (
          <div className="space-y-8">
            <form
              onSubmit={handleTrackOrder}
              className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-6 md:grid-cols-12 md:items-end"
            >
              <div className="md:col-span-4">
                <label className="mb-1 block text-xs text-slate-300">
                  Order Number
                </label>
                <input
                  type="text"
                  required
                  value={trackNumber}
                  onChange={(e) => setTrackNumber(e.target.value)}
                  placeholder="ORD-2026-1001"
                  className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 font-mono text-sm text-white"
                />
              </div>
              <div className="md:col-span-5">
                <label className="mb-1 block text-xs text-slate-300">
                  Customer Email (optional)
                </label>
                <input
                  type="email"
                  value={trackEmail}
                  onChange={(e) => setTrackEmail(e.target.value)}
                  placeholder="demo@velostore.dev"
                  className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Track Order
                </button>
              </div>
            </form>

            {trackedOrder && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <Package className="h-5 w-5 text-emerald-400" />
                      <h2 className="font-mono text-xl font-extrabold text-white">
                        {trackedOrder.order_number}
                      </h2>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold uppercase text-emerald-300">
                        {trackedOrder.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Tracking ID:{" "}
                      <span className="font-mono text-slate-200">
                        {trackedOrder.tracking_code}
                      </span>{" "}
                      • {trackedOrder.customer_name} ({trackedOrder.shipping_city},{" "}
                      {trackedOrder.shipping_country})
                    </p>
                  </div>

                  {trackedOrder.status !== "delivered" && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAdvanceOrderStatus(trackedOrder.order_number)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Simulate Next Fulfillment Step
                    </button>
                  )}
                </div>

                {/* 4-Step Timeline */}
                <div className="my-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {ORDER_STEPS.map((step, idx) => {
                    const currentIdx = ORDER_STEPS.findIndex(
                      (s) => s.key === trackedOrder.status
                    );
                    const done = idx <= currentIdx;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-xl border p-3.5 ${
                          done
                            ? "border-emerald-500/40 bg-emerald-500/10"
                            : "border-white/10 bg-[#060911]"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            className={`h-4 w-4 ${
                              done ? "text-emerald-400" : "text-slate-600"
                            }`}
                          />
                          <span
                            className={`text-xs font-bold ${
                              done ? "text-white" : "text-slate-500"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2 border-t border-white/10 pt-4">
                  {trackedOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-xs text-slate-300"
                    >
                      <span>
                        {item.product_name} ({item.variant_label}) × {item.quantity}
                      </span>
                      <span className="font-mono text-white">
                        {money(item.line_total_cents)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-white/10 pt-3 text-sm font-extrabold text-white">
                    <span>Total Paid</span>
                    <span>{money(trackedOrder.total_cents)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== CUSTOMER ORDER HISTORY ==================== */}
        {view === "orders" && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-white">My Orders</h2>
            {myOrders.length === 0 ? (
              <p className="text-sm text-slate-400">No orders placed yet.</p>
            ) : (
              myOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-5"
                >
                  <div>
                    <p className="font-mono text-sm font-bold text-white">
                      {o.order_number}
                    </p>
                    <p className="text-xs text-slate-400">
                      Status: {o.status.toUpperCase()} • {o.items.length} item(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-emerald-400">
                      {money(o.total_cents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTrackedOrder(o);
                        setTrackNumber(o.order_number);
                        setTrackEmail(o.customer_email);
                        setView("track");
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Track
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* ==================== SLIDE-OVER CART DRAWER ==================== */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col justify-between border-l border-white/15 bg-[#090e1a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="text-base font-extrabold text-white">
                Shopping Cart ({cart?.items_count ?? 0})
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-4 flex-1 space-y-3 overflow-y-auto">
              {!cart || cart.items.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  Your cart is empty. Pick a variant from the store!
                </p>
              ) : (
                cart.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-[#060911] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-white">
                          {item.product_name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {item.size} / {item.color_name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center font-mono text-xs">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-bold text-emerald-400">
                        {money(item.line_total_cents)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart && cart.items.length > 0 && (
              <div className="space-y-4 border-t border-white/10 pt-4">
                {cart.applied_coupon ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                    <span className="flex items-center gap-1.5 font-mono font-bold">
                      <Tag className="h-3.5 w-3.5" /> {cart.applied_coupon.code} applied
                    </span>
                    <button type="button" onClick={handleRemoveCoupon}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Coupon code (e.g. SAVE20)"
                        className="flex-1 rounded-xl border border-white/10 bg-[#060911] px-3 py-2 font-mono text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon()}
                        className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white"
                      >
                        Apply
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      {["SAVE20", "FLAT15", "WELCOME10"].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleApplyCoupon(c)}
                          className="rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:bg-white/10"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span>{money(cart.subtotal_cents)}</span>
                  </div>
                  {cart.discount_cents > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount</span>
                      <span>-{money(cart.discount_cents)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-400">
                    <span>Shipping</span>
                    <span>
                      {cart.shipping_cents === 0 ? "Free" : money(cart.shipping_cents)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 text-sm font-extrabold text-white">
                    <span>Total</span>
                    <span>{money(cart.total_cents)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setView("checkout");
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== AUTH MODAL ==================== */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0b101d] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">
                {authMode === "login" ? "Customer Sign In" : "Create Account"}
              </h2>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
              {authMode === "register" && (
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
                />
              )}
              <input
                type="email"
                required
                placeholder="Email"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={authForm.password}
                onChange={(e) =>
                  setAuthForm({ ...authForm, password: e.target.value })
                }
                className="w-full rounded-xl border border-white/10 bg-[#060911] px-3.5 py-2.5 text-sm text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950"
              >
                {authMode === "login" ? "Sign In & Merge Cart" : "Create Account"}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
              <button
                type="button"
                onClick={() =>
                  setAuthMode(authMode === "login" ? "register" : "login")
                }
                className="underline"
              >
                {authMode === "login" ? "Need an account?" : "Already registered?"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setAuthForm({
                    name: "",
                    email: "demo@velostore.dev",
                    password: "password123",
                  })
                }
                className="text-emerald-400"
              >
                Use Demo User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
