import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { API_BASE } from "@/lib/api";
import {
  ADMIN_COOKIE_NAME,
  getAdminSession,
  getExpectedAdminCredentials,
  signAdminToken,
  type AdminSessionUser,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const STAFF_COOKIE_NAME = "px_staff_session";

function extractCookieValue(setCookieHeader: string | null, name: string): string | null {
  if (!setCookieHeader) return null;
  const regex = new RegExp(`${name}=([^;]+)`);
  const match = setCookieHeader.match(regex);
  return match?.[1] ?? null;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const staffToken = cookieStore.get(STAFF_COOKIE_NAME)?.value;
    if (staffToken) {
      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          cache: "no-store",
          signal: AbortSignal.timeout(2500),
          headers: {
            Cookie: `${STAFF_COOKIE_NAME}=${staffToken}`,
          },
        });
        if (res.ok) {
          const data = (await res.json()) as {
            user?: { userId?: string; id?: string; email: string; name: string; role: string };
          };
          if (data.user) {
            const user: AdminSessionUser = {
              id: data.user.id ?? data.user.userId ?? "staff",
              email: data.user.email,
              name: data.user.name,
              role: data.user.role,
            };
            return NextResponse.json({ user }, { headers: { "Cache-Control": "no-store" } });
          }
        }
      } catch {
        // Fall through to signed Next.js admin cookie
      }
    }

    const localAdmin = await getAdminSession();
    if (localAdmin) {
      return NextResponse.json({ user: localAdmin }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  } catch {
    return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    let backendRes: Response;
    try {
      backendRes = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        signal: AbortSignal.timeout(2500),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      // NestJS backend unreachable (e.g. Vercel or local without NestJS) — verify via Next.js signed Admin auth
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
      const adminToken = signAdminToken(user);
      const res = NextResponse.json({ user });
      res.cookies.set(ADMIN_COOKIE_NAME, adminToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 12 * 60 * 60,
      });
      return res;
    }

    const data = (await backendRes.json().catch(() => ({}))) as {
      user?: AdminSessionUser;
      message?: string | string[];
    };

    if (!backendRes.ok || !data.user) {
      const msg = Array.isArray(data.message) ? data.message[0] : data.message;
      return NextResponse.json({ error: msg || "Invalid email or password." }, { status: backendRes.status || 401 });
    }

    const staffToken = extractCookieValue(backendRes.headers.get("set-cookie"), STAFF_COOKIE_NAME);
    const adminToken = signAdminToken(data.user);

    const res = NextResponse.json({ user: data.user });
    if (staffToken) {
      res.cookies.set(STAFF_COOKIE_NAME, staffToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 8 * 60 * 60,
      });
    }
    res.cookies.set(ADMIN_COOKIE_NAME, adminToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 8 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  try {
    const cookieStore = await cookies();
    const staffToken = cookieStore.get(STAFF_COOKIE_NAME)?.value;
    if (staffToken) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: { Cookie: `${STAFF_COOKIE_NAME}=${staffToken}` },
      }).catch(() => {});
    }
  } catch {
    // ignore logout proxy errors
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(STAFF_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
