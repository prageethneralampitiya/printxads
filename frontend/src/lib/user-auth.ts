"use client";

import { useEffect, useState } from "react";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone?: string;
  verified?: boolean;
  createdAt: string;
}

interface StoredUser extends UserAccount {
  password: string;
}

const USERS_KEY = "printx_users_v1";
const SESSION_KEY = "printx_current_user_v1";
const CART_KEY = "printx_cart_v1";
const INVITE_KEY = "printx_invite_platform_v1";
const ACCOUNT_DATA_PREFIX = "printx_account_sync_";
const AUTH_EVENT = "printx-auth-change";

function readUsers(): StoredUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser(): UserAccount | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as UserAccount) : null;
  } catch {
    return null;
  }
}

/**
 * Syncs cached guest cart and invitation draft into the user's account storage,
 * or restores previously saved account data if the cache is empty.
 */
export function syncCachedDataToAccount(userId: string): { syncedCart: number; syncedInvite: boolean } {
  if (typeof window === "undefined") return { syncedCart: 0, syncedInvite: false };
  const acctKey = `${ACCOUNT_DATA_PREFIX}${userId}`;
  let existingAcct: { cart?: unknown[]; invite?: unknown } = {};
  try {
    const rawAcct = window.localStorage.getItem(acctKey);
    if (rawAcct) existingAcct = JSON.parse(rawAcct) as { cart?: unknown[]; invite?: unknown };
  } catch {
    existingAcct = {};
  }

  let cachedCart: unknown[] = [];
  try {
    const rawCart = window.localStorage.getItem(CART_KEY);
    if (rawCart) cachedCart = JSON.parse(rawCart) as unknown[];
  } catch {
    cachedCart = [];
  }

  let cachedInvite: unknown = null;
  try {
    const rawInvite = window.localStorage.getItem(INVITE_KEY);
    if (rawInvite) cachedInvite = JSON.parse(rawInvite);
  } catch {
    cachedInvite = null;
  }

  // Prefer active cache if present; otherwise restore from account backup
  const mergedCart = cachedCart.length > 0 ? cachedCart : (existingAcct.cart ?? []);
  const mergedInvite = cachedInvite ?? existingAcct.invite ?? null;

  if (mergedCart.length > 0) {
    window.localStorage.setItem(CART_KEY, JSON.stringify(mergedCart));
    window.dispatchEvent(new CustomEvent("printx-cart-change"));
  }
  if (mergedInvite) {
    window.localStorage.setItem(INVITE_KEY, JSON.stringify(mergedInvite));
  }

  window.localStorage.setItem(
    acctKey,
    JSON.stringify({
      cart: mergedCart,
      invite: mergedInvite,
      syncedAt: new Date().toISOString(),
    }),
  );

  return { syncedCart: mergedCart.length, syncedInvite: Boolean(mergedInvite) };
}

export function registerAccount(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  verified?: boolean;
}): { ok: true; user: UserAccount; syncedCart: number; syncedInvite: boolean } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim() || !email || input.password.length < 4) {
    return { ok: false, error: "Please enter your name, valid email, and a password (min 4 chars)." };
  }
  const users = readUsers();
  if (users.some((u) => u.email === email)) {
    return { ok: false, error: "An account with this email already exists. Please sign in." };
  }
  const newUser: StoredUser = {
    id: `usr_${Date.now().toString(36)}`,
    name: input.name.trim(),
    email,
    phone: input.phone?.trim() || undefined,
    verified: input.verified ?? false,
    password: input.password,
    createdAt: new Date().toISOString(),
  };
  writeUsers([newUser, ...users]);

  const publicUser: UserAccount = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    phone: newUser.phone,
    verified: newUser.verified,
    createdAt: newUser.createdAt,
  };
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));
  const synced = syncCachedDataToAccount(publicUser.id);
  window.dispatchEvent(new CustomEvent(AUTH_EVENT));
  return { ok: true, user: publicUser, ...synced };
}

export function loginAccount(input: {
  email: string;
  password: string;
}): { ok: true; user: UserAccount; syncedCart: number; syncedInvite: boolean } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  const users = readUsers();
  const found = users.find((u) => u.email === email && u.password === input.password);
  if (!found) {
    return { ok: false, error: "Invalid email or password." };
  }
  const publicUser: UserAccount = {
    id: found.id,
    name: found.name,
    email: found.email,
    phone: found.phone,
    verified: found.verified,
    createdAt: found.createdAt,
  };
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));
  const synced = syncCachedDataToAccount(publicUser.id);
  window.dispatchEvent(new CustomEvent(AUTH_EVENT));
  return { ok: true, user: publicUser, ...synced };
}

export function resetAccountPassword(input: {
  email: string;
  newPassword: string;
}): { ok: true } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  if (!email || input.newPassword.length < 4) {
    return { ok: false, error: "Password must be at least 4 characters." };
  }
  const users = readUsers();
  const idx = users.findIndex((u) => u.email === email);
  if (idx === -1) {
    return { ok: false, error: "No account found with this email address." };
  }
  users[idx] = { ...users[idx]!, password: input.newPassword, verified: true };
  writeUsers(users);
  return { ok: true };
}

export function accountExists(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return readUsers().some((u) => u.email === normalized);
}

export function logoutAccount(): void {
  if (typeof window === "undefined") return;
  const current = getCurrentUser();
  if (current) {
    syncCachedDataToAccount(current.id);
  }
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new CustomEvent(AUTH_EVENT));
}

export function useUserAuth() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => setUser(getCurrentUser());
    sync();
    setHydrated(true);
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { user, hydrated };
}
