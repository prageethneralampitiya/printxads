import { NextResponse } from "next/server";
import { getCartInterest, updateCartInterest } from "@/lib/events-r2";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const sessionId = searchParams.get("sessionId") ?? undefined;
    if (!slug) {
      return NextResponse.json({ error: "Missing slug" }, { status: 400 });
    }
    const interest = await getCartInterest(slug, sessionId);
    return NextResponse.json({ interest }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load cart interest" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      slug?: string;
      sessionId?: string;
      tiers?: Record<string, number>;
    };
    if (!body.slug || !body.sessionId) {
      return NextResponse.json({ error: "Missing slug or sessionId" }, { status: 400 });
    }
    const interest = await updateCartInterest(body.slug, body.sessionId, body.tiers ?? {});
    return NextResponse.json({ interest });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update cart interest" },
      { status: 500 },
    );
  }
}
