import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      process.env.R2_PUBLIC_URL,
  );
}

let cachedR2Client: S3Client | null = null;
const jsonReadCache = new Map<string, { value: unknown; expiresAt: number }>();
const JSON_CACHE_TTL_MS = 60_000; // 60s server-side cache; invalidated on write/delete

export function getR2Client(): S3Client {
  if (!cachedR2Client) {
    cachedR2Client = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return cachedR2Client;
}

export async function uploadToR2(
  key: string,
  body: Buffer | string,
  contentType: string,
): Promise<string> {
  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: contentType === "application/json" ? "no-cache" : "public, max-age=31536000, immutable",
    }),
  );
  jsonReadCache.delete(key);
  const base = process.env.R2_PUBLIC_URL!.replace(/\/+$/, "");
  return `${base}/${key}`;
}

export async function getJsonFromR2<T>(key: string): Promise<T | null> {
  if (!isR2Configured()) return null;
  const cached = jsonReadCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value as T | null;
  }
  try {
    const client = getR2Client();
    const res = await client.send(
      new GetObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: key,
      }),
      { abortSignal: AbortSignal.timeout(2500) },
    );
    const text = await res.Body?.transformToString();
    const parsed = text ? (JSON.parse(text) as T) : null;
    jsonReadCache.set(key, { value: parsed, expiresAt: Date.now() + JSON_CACHE_TTL_MS });
    return parsed;
  } catch {
    return cached ? (cached.value as T | null) : null;
  }
}

export async function deleteFromR2(key: string): Promise<void> {
  if (!isR2Configured() || !key) return;
  const client = getR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
    }),
  );
  jsonReadCache.delete(key);
}

export function extractR2Key(url: string): string | null {
  if (!url) return null;
  const pubBase = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");
  if (pubBase && url.startsWith(pubBase + "/")) {
    return url.slice(pubBase.length + 1);
  }
  try {
    const parsed = new URL(url);
    if (parsed.hostname.endsWith(".r2.dev")) {
      return parsed.pathname.replace(/^\/+/, "") || null;
    }
  } catch {
    // not an absolute URL
  }
  return null;
}

export interface TrashedImage {
  id: string;
  url: string;
  key: string;
  label: string;
  targetKey?: string; // e.g. "hero:printing", "product:cover-pages:main", "shop:logo"
  replacedAt: string;
  expiresAt: string;
}

export const TRASH_CONFIG_KEY = "config/image-trash.json";
export const TRASH_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours

export async function loadTrashedImages(): Promise<TrashedImage[]> {
  const items = await getJsonFromR2<TrashedImage[]>(TRASH_CONFIG_KEY);
  return Array.isArray(items) ? items : [];
}

export async function saveTrashedImages(items: TrashedImage[]): Promise<void> {
  if (!isR2Configured()) return;
  await uploadToR2(TRASH_CONFIG_KEY, JSON.stringify(items), "application/json");
}

/** Permanently deletes any trashed images older than 48 hours from R2 storage. */
export async function purgeExpiredTrash(): Promise<{ active: TrashedImage[]; purgedCount: number }> {
  if (!isR2Configured()) return { active: [], purgedCount: 0 };
  const all = await loadTrashedImages();
  if (all.length === 0) return { active: [], purgedCount: 0 };

  const now = Date.now();
  const expired: TrashedImage[] = [];
  const active: TrashedImage[] = [];

  for (const item of all) {
    const exp = new Date(item.expiresAt).getTime();
    if (Number.isFinite(exp) && exp <= now) {
      expired.push(item);
    } else {
      active.push(item);
    }
  }

  if (expired.length > 0) {
    await Promise.allSettled(expired.map((item) => deleteFromR2(item.key)));
    await saveTrashedImages(active);
  }

  return { active, purgedCount: expired.length };
}
