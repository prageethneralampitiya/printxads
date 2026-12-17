/**
 * Normalizes a scanned QR payload (raw signed `QR-XXXX.hmac`, ticket code `QR-XXXX`,
 * or URL containing `?qrToken=` / `?token=`) into a clean check-in token.
 */
export function extractQrTokenFromScan(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      const fromQuery =
        parsed.searchParams.get("qrToken") ||
        parsed.searchParams.get("token") ||
        parsed.searchParams.get("code");
      if (fromQuery && fromQuery.trim().length >= 4) {
        return fromQuery.trim();
      }
    } catch {
      // Fall through to raw check
    }
  }

  // Signed QR tokens (`QR-XXXX.<hex>`) or human-readable ticket codes (`QR-XXXX`)
  if (/^[A-Za-z0-9_-]{4,64}(\.[A-Fa-f0-9]{16,128})?$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

/**
 * Prevents duplicate check-in API calls while the same QR code remains in the camera frame.
 */
export class ScanCooldownTracker {
  private readonly seenAt = new Map<string, number>();

  constructor(private readonly cooldownMs = 3500) {}

  shouldProcess(token: string, now = Date.now()): boolean {
    const prev = this.seenAt.get(token);
    if (prev !== undefined && now - prev < this.cooldownMs) {
      return false;
    }
    this.seenAt.set(token, now);
    return true;
  }

  reset(): void {
    this.seenAt.clear();
  }
}
