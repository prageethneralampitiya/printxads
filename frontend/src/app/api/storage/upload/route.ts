import { NextResponse } from "next/server";
import { isR2Configured, purgeExpiredTrash, uploadToR2 } from "@/lib/r2";

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB (supports video/audio/images)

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

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 10 MB limit." }, { status: 400 });
    }

    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const key = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName || "upload.bin"}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const url = await uploadToR2(key, buffer, file.type || "application/octet-stream");
    // Clean up any replaced images older than 48h in the background
    void purgeExpiredTrash();
    return NextResponse.json({ url, key, storage: "r2", configured: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
