"use client";

import { useEffect, useState } from "react";
import { type Product, products as defaultProducts } from "@/data/products";
import { fetchRemoteConfig, pushRemoteConfig } from "@/lib/storage-client";

export interface CustomProduct extends Product {
  customImage?: string;
  images?: string[];
}

const PRODUCTS_KEY = "printx_products_v1";
const PRODUCTS_EVENT = "printx-products-updated";

export function loadCustomProducts(): CustomProduct[] {
  if (typeof window === "undefined") return defaultProducts;
  try {
    const raw = window.localStorage.getItem(PRODUCTS_KEY);
    if (!raw) return defaultProducts;
    const parsed = JSON.parse(raw) as CustomProduct[];
    return parsed.length > 0 ? parsed : defaultProducts;
  } catch {
    return defaultProducts;
  }
}

export function saveCustomProducts(list: CustomProduct[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(PRODUCTS_EVENT));
  void pushRemoteConfig({ products: list });
}

export function resetCustomProducts(): CustomProduct[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(PRODUCTS_KEY);
    window.dispatchEvent(new Event(PRODUCTS_EVENT));
  }
  return defaultProducts;
}

export function useCustomProducts(initial: Product[] = defaultProducts): CustomProduct[] {
  const [list, setList] = useState<CustomProduct[]>(initial);

  useEffect(() => {
    const stored = typeof window !== "undefined" ? window.localStorage.getItem(PRODUCTS_KEY) : null;
    if (stored) {
      setList(loadCustomProducts());
    }
    const sync = () => setList(loadCustomProducts());
    window.addEventListener(PRODUCTS_EVENT, sync);
    window.addEventListener("storage", sync);

    void fetchRemoteConfig().then((remote) => {
      if (remote?.configured && Array.isArray(remote.products) && remote.products.length > 0) {
        const remoteList = remote.products as CustomProduct[];
        window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(remoteList));
        setList(remoteList);
      }
    });

    return () => {
      window.removeEventListener(PRODUCTS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return list;
}
