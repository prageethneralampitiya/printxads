"use client";

/** Compress an image on canvas as a fallback when R2 is not configured yet. */
function compressToDataUrl(file: File, maxDim = 1000, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== "string") return reject(new Error("Invalid image data."));
      if (file.type === "image/svg+xml" || file.size < 90_000) {
        return resolve(dataUrl);
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(dataUrl);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export interface UploadResult {
  url: string;
  storage: "r2" | "local";
}

/**
 * Automatically uploads any image/file to Cloudflare R2 via /api/storage/upload.
 * If R2 environment variables are not configured yet, gracefully falls back to
 * compressed local browser storage data URLs.
 */
export async function uploadMediaFile(file: File, folder = "products"): Promise<UploadResult> {
  try {
    const form = new FormData();
    form.append("file", file);
    form.append("folder", folder);

    const res = await fetch("/api/storage/upload", {
      method: "POST",
      body: form,
    });

    if (res.ok) {
      const data = (await res.json()) as { url?: string };
      if (data.url) {
        return { url: data.url, storage: "r2" };
      }
    } else if (res.status !== 503) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || "R2 upload failed.");
    }
  } catch (err) {
    // Only fall back to local if R2 is not configured; rethrow actual upload errors
    if (err instanceof Error && err.message !== "Failed to fetch" && !err.message.includes("not configured")) {
      throw err;
    }
  }

  const localUrl = await compressToDataUrl(file);
  return { url: localUrl, storage: "local" };
}

export interface RemoteConfigResponse {
  configured: boolean;
  homeConfig: unknown;
  products: unknown;
}

let remoteConfigPromise: Promise<RemoteConfigResponse | null> | null = null;

/** Fetch R2-stored config/products once per session/page load. */
export function fetchRemoteConfig(force = false): Promise<RemoteConfigResponse | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!remoteConfigPromise || force) {
    remoteConfigPromise = fetch("/api/storage/config", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<RemoteConfigResponse>) : null))
      .catch(() => null);
  }
  return remoteConfigPromise;
}

/** Persist homeConfig and/or products to Cloudflare R2 if configured. */
export async function pushRemoteConfig(payload: {
  homeConfig?: unknown;
  products?: unknown;
}): Promise<boolean> {
  try {
    const res = await fetch("/api/storage/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      remoteConfigPromise = null;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export interface TrashedImageItem {
  id: string;
  url: string;
  key: string;
  label: string;
  targetKey?: string;
  replacedAt: string;
  expiresAt: string;
}

/** Queue a replaced R2 image for automatic deletion after 48 hours. */
export async function trashPreviousImage(
  previousUrl: string | undefined,
  label: string,
  targetKey?: string,
): Promise<TrashedImageItem[]> {
  if (!previousUrl || !previousUrl.trim()) return [];
  try {
    const res = await fetch("/api/storage/trash", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "trash", url: previousUrl, label, targetKey }),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: TrashedImageItem[] };
    return data.items ?? [];
  } catch {
    return [];
  }
}

/** Recall a replaced image from the 48h trash so it is kept in R2 and not deleted. */
export async function recallTrashedImage(opts: {
  id?: string;
  url?: string;
}): Promise<{ recalled: TrashedImageItem | null; items: TrashedImageItem[] }> {
  try {
    const res = await fetch("/api/storage/trash", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "recall", ...opts }),
    });
    if (!res.ok) return { recalled: null, items: [] };
    const data = (await res.json()) as {
      recalled?: TrashedImageItem | null;
      items?: TrashedImageItem[];
    };
    return { recalled: data.recalled ?? null, items: data.items ?? [] };
  } catch {
    return { recalled: null, items: [] };
  }
}

/** List all active (within 48h) replaced images and auto-purge expired ones on R2. */
export async function listTrashedImages(): Promise<{
  items: TrashedImageItem[];
  purgedCount: number;
}> {
  try {
    const res = await fetch("/api/storage/trash", { cache: "no-store" });
    if (!res.ok) return { items: [], purgedCount: 0 };
    const data = (await res.json()) as { items?: TrashedImageItem[]; purgedCount?: number };
    return { items: data.items ?? [], purgedCount: data.purgedCount ?? 0 };
  } catch {
    return { items: [], purgedCount: 0 };
  }
}

/** Permanently delete a trashed image from R2 immediately. */
export async function deleteTrashedImageNow(id: string): Promise<TrashedImageItem[]> {
  try {
    const res = await fetch("/api/storage/trash", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: TrashedImageItem[] };
    return data.items ?? [];
  } catch {
    return [];
  }
}
