import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  TRASH_TTL_MS,
  type TrashedImage,
  deleteFromR2,
  extractR2Key,
  isR2Configured,
  purgeExpiredTrash,
  saveTrashedImages,
} from "@/lib/r2";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }
  if (!isR2Configured()) {
    return NextResponse.json({ configured: false, items: [], purgedCount: 0 });
  }
  const { active, purgedCount } = await purgeExpiredTrash();
  return NextResponse.json({ configured: true, items: active, purgedCount });
}

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }
  if (!isR2Configured()) {
    return NextResponse.json({ configured: false, items: [] }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      action?: "trash" | "recall" | "delete" | "purge";
      id?: string;
      url?: string;
      label?: string;
      targetKey?: string;
    };

    const { active, purgedCount } = await purgeExpiredTrash();
    const action = body.action ?? "purge";

    if (action === "trash" && body.url) {
      const key = extractR2Key(body.url);
      if (!key) {
        // Non-R2 local/external URLs are not stored on R2, nothing to delete
        return NextResponse.json({ ok: true, items: active, purgedCount, tracked: false });
      }
      const now = Date.now();
      const entry: TrashedImage = {
        id: `tr-${now}-${Math.random().toString(36).slice(2, 7)}`,
        url: body.url,
        key,
        label: body.label || "Replaced Image",
        targetKey: body.targetKey,
        replacedAt: new Date(now).toISOString(),
        expiresAt: new Date(now + TRASH_TTL_MS).toISOString(),
      };
      // Deduplicate same URL if already trashed
      const next = [entry, ...active.filter((x) => x.url !== body.url)];
      await saveTrashedImages(next);
      return NextResponse.json({ ok: true, item: entry, items: next, purgedCount, tracked: true });
    }

    if (action === "recall") {
      const found = active.find((x) => (body.id ? x.id === body.id : x.url === body.url));
      const next = active.filter((x) => (body.id ? x.id !== body.id : x.url !== body.url));
      if (found) {
        await saveTrashedImages(next);
      }
      return NextResponse.json({ ok: true, recalled: found ?? null, items: next, purgedCount });
    }

    if (action === "delete" && body.id) {
      const target = active.find((x) => x.id === body.id);
      if (target) {
        await deleteFromR2(target.key);
      }
      const next = active.filter((x) => x.id !== body.id);
      await saveTrashedImages(next);
      return NextResponse.json({ ok: true, items: next, purgedCount });
    }

    return NextResponse.json({ ok: true, items: active, purgedCount });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Trash operation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
