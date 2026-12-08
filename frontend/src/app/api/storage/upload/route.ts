import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { isR2Configured, purgeExpiredTrash, uploadToR2 } from "@/lib/r2";

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB for admin media
const PUBLIC_MAX_BYTES = 10 * 1024 * 1024; // 10 MB for public receipts / artwork
const PUBLIC_FOLDERS = new Set(["receipts", "invitations", "artwork"]);
const ALLOWED_MIME_PREFIXES = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "video/mp4", "video/webm", "audio/mpeg"];

export async function POST(req: Request) {
  if (!isR2Configured()) {
    return NextResponse.json(
      { error: "Cloudflare R2 is not configured yet.", configured: false },
      { status: 503 },
    );
  }

  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const folderRaw = String(form.get("folder") || "media").replace(/[^a-zA-Z0-9_-]/g, "");
    const folder = folderRaw || "media";

    if (!PUBLIC_FOLDERS.has(folder)) {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json({ error: "Admin authentication required for this upload folder." }, { status: 401 });
      }
    }

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const mime = (file.type || "").toLowerCase();
    if (!ALLOWED_MIME_PREFIXES.some((allowed) => mime === allowed)) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: JPG, PNG, WebP, GIF, PDF, MP4, WebM, MP3." },
        { status: 400 },
      );
    }

    const limit = PUBLIC_FOLDERS.has(folder) ? PUBLIC_MAX_BYTES : MAX_BYTES;
    if (file.size > limit) {
      return NextResponse.json(
        { error: `File exceeds ${Math.round(limit / (1024 * 1024))} MB limit.` },
        { status: 400 },
      );
    }

    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const key = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName || "upload.bin"}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const url = await uploadToR2(key, buffer, mime);
    void purgeExpiredTrash();
    return NextResponse.json({ url, key, storage: "r2", configured: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
