"use client";

import { useEffect, useState } from "react";

export interface CartItem {
  id: string;
  productSlug: string;
  productName: string;
  sizeId: string;
  sizeLabel: string;
  materialId: string;
  materialLabel: string;
  finishId: string;
  finishLabel: string;
  quantity: number;
  unitMinor: number;
  totalMinor: number;
  artworkName: string;
  proofRequired: boolean;
}

export interface LocalOrderRecord {
  reference: string;
  email: string;
  status: string;
  productName: string;
  quantity: number;
  totalMinor: number;
  proofRequired: boolean;
  approvedAt: string | null;
  deliveryMethod: "DELIVERY" | "PICKUP";
  paymentMethod: "CARD" | "BANK_TRANSFER" | "CASH";
  createdAt: string;
}

const CART_KEY = "printx_cart_v1";
const ORDERS_KEY = "printx_orders_v1";
const CART_EVENT = "printx-cart-updated";

export function loadCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CART_EVENT));
}

export function addToCart(item: Omit<CartItem, "id">): CartItem[] {
  const current = loadCart();
  const next: CartItem[] = [
    ...current,
    { ...item, id: `${item.productSlug}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
  ];
  saveCart(next);
  return next;
}

export function removeFromCart(id: string): CartItem[] {
  const next = loadCart().filter((i) => i.id !== id);
  saveCart(next);
  return next;
}

export function clearCart(): void {
  saveCart([]);
}

export function loadAllLocalOrders(): LocalOrderRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    return raw ? (JSON.parse(raw) as LocalOrderRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalOrder(order: LocalOrderRecord): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    const list: LocalOrderRecord[] = raw ? (JSON.parse(raw) as LocalOrderRecord[]) : [];
    list.unshift(order);
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify(list.slice(0, 25)));
    void fetch("/api/orders/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "print_order", order }),
    }).catch(() => undefined);
  } catch {
    // ignore storage errors
  }
}

export function findLocalOrder(reference: string, email: string): LocalOrderRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (!raw) return null;
    const list = JSON.parse(raw) as LocalOrderRecord[];
    const refNorm = reference.trim().toUpperCase();
    const emailNorm = email.trim().toLowerCase();
    return list.find((o) => o.reference.toUpperCase() === refNorm && o.email.toLowerCase() === emailNorm) ?? null;
  } catch {
    return null;
  }
}

export function approveLocalOrder(reference: string, email: string): LocalOrderRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (!raw) return null;
    const list = JSON.parse(raw) as LocalOrderRecord[];
    const refNorm = reference.trim().toUpperCase();
    const emailNorm = email.trim().toLowerCase();
    let updated: LocalOrderRecord | null = null;
    const next = list.map((o) => {
      if (o.reference.toUpperCase() === refNorm && o.email.toLowerCase() === emailNorm) {
        updated = { ...o, status: "READY_TO_PRINT", approvedAt: new Date().toISOString() };
        return updated;
      }
      return o;
    });
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify(next));
    return updated;
  } catch {
    return null;
  }
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    setItems(loadCart());
    const sync = () => setItems(loadCart());
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const subtotalMinor = items.reduce((sum, i) => sum + i.totalMinor, 0);
  return { items, count: items.length, subtotalMinor };
}
