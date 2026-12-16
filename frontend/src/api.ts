import { handleDemoApi } from "./demoApi";

const API_BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "velostore_sanctum_token";
const GUEST_CART_KEY = "velostore_guest_cart_token";
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

if (DEMO_MODE && !localStorage.getItem(TOKEN_KEY)) {
  localStorage.setItem(TOKEN_KEY, "velo-demo-token");
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getOrCreateGuestToken(): string {
  let token = localStorage.getItem(GUEST_CART_KEY);
  if (!token) {
    token =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(GUEST_CART_KEY, token);
  }
  return token;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (DEMO_MODE) {
    return handleDemoApi<T>(path, options);
  }

  const authToken = getAuthToken();
  const guestToken = getOrCreateGuestToken();

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Cart-Token": guestToken,
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || json.error || `Request failed (${res.status})`);
  }
  return json as T;
}
