import { NextResponse, type NextRequest } from "next/server";

/** Per-request nonce CSP. Scripts need the nonce; no inline script is allowed otherwise. */
export function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/v1";
  let apiOrigin = "";
  try {
    apiOrigin = new URL(apiUrl).origin;
  } catch {
    apiOrigin = "";
  }
  const r2OriginList = ["https://*.r2.dev"];
  try {
    if (process.env.R2_PUBLIC_URL) r2OriginList.push(new URL(process.env.R2_PUBLIC_URL).origin);
    if (process.env.NEXT_PUBLIC_R2_PUBLIC_URL) {
      r2OriginList.push(new URL(process.env.NEXT_PUBLIC_R2_PUBLIC_URL).origin);
    }
  } catch {
    // ignore invalid URL
  }
  const uniqueR2 = Array.from(new Set(r2OriginList));
  const connectSources = ["'self'", "blob:", "data:", apiOrigin, ...uniqueR2, dev ? "http://localhost:4000 http://127.0.0.1:4000" : ""].filter(Boolean).join(" ");

  const imgSources = ["'self'", "data:", "blob:", ...uniqueR2].filter(Boolean).join(" ");
  const mediaSources = ["'self'", "data:", "blob:", ...uniqueR2].filter(Boolean).join(" ");

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSources}`,
    `media-src ${mediaSources}`,
    "font-src 'self'",
    `connect-src ${connectSources}`,
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://sandbox.payhere.lk https://www.payhere.lk",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest).*)",
    },
  ],
};
