import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getAdminSession,
  getExpectedAdminCredentials,
  signAdminToken,
  type AdminSessionUser,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    const expected = getExpectedAdminCredentials();
    if (email !== expected.email || password !== expected.password) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const user: AdminSessionUser = {
      id: "admin-1",
      email: expected.email,
      name: "Print X Admin",
      role: "ADMIN",
    };

    const token = signAdminToken(user);
    const res = NextResponse.json({ user });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
