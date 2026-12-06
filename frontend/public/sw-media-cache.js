const CACHE_NAME = "printx-r2-media-v1";

function isMediaRequest(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.hostname.endsWith(".r2.dev") && !u.pathname.startsWith("/config/")) return true;
    if (u.pathname.startsWith("/invitations-media/") || u.pathname.startsWith("/images/invitations/")) return true;
  } catch {
    return false;
  }
  return false;
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});

async function handleMediaFetch(request) {
  const cache = await caches.open(CACHE_NAME);
  const rangeHeader = request.headers.get("range");
  const cacheKey = new Request(request.url, { method: "GET" });
  let cached = await cache.match(cacheKey);

  if (!cached && !rangeHeader) {
    const netRes = await fetch(request);
    if (netRes.ok && netRes.status === 200) {
      cache.put(cacheKey, netRes.clone()).catch(() => {});
    }
    return netRes;
  }

  if (!cached) {
    // Pass Range request through to network directly while not yet cached
    return fetch(request);
  }

  if (!rangeHeader) {
    return cached;
  }

  // Serve Range request (206 Partial Content) from cached full response for instant video seeking
  const buf = await cached.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  const start = match ? Number(match[1]) : 0;
  const end = match && match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  const sliced = buf.slice(start, end + 1);

  return new Response(sliced, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "application/octet-stream",
      "Content-Range": `bytes ${start}-${end}/${total}`,
      "Content-Length": String(sliced.byteLength),
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (!isMediaRequest(event.request.url)) return;
  event.respondWith(handleMediaFetch(event.request));
});
