import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getJsonFromR2, isR2Configured, uploadToR2 } from "@/lib/r2";

const HOME_KEY = "config/home.json";
const PRODUCTS_KEY = "config/products.json";

export async function GET() {
  if (!isR2Configured()) {
    return NextResponse.json({ configured: false, homeConfig: null, products: null });
  }
  const [homeConfig, products] = await Promise.all([
    getJsonFromR2<unknown>(HOME_KEY),
    getJsonFromR2<unknown>(PRODUCTS_KEY),
  ]);
  return NextResponse.json({ configured: true, homeConfig, products });
}

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }
  if (!isR2Configured()) {
    return NextResponse.json(
      { error: "Cloudflare R2 is not configured yet.", configured: false },
      { status: 503 },
    );
  }
  try {
    const body = (await req.json()) as { homeConfig?: unknown; products?: unknown };
    const tasks: Promise<string>[] = [];
    if (body.homeConfig !== undefined) {
      tasks.push(uploadToR2(HOME_KEY, JSON.stringify(body.homeConfig), "application/json"));
    }
    if (body.products !== undefined) {
      tasks.push(uploadToR2(PRODUCTS_KEY, JSON.stringify(body.products), "application/json"));
    }
    await Promise.all(tasks);
    return NextResponse.json({ ok: true, storage: "r2" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save config to R2";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
