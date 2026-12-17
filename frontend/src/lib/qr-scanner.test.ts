import { describe, expect, it } from "vitest";
import { extractQrTokenFromScan, ScanCooldownTracker } from "./qr-scanner";

describe("Gate Camera QR Scanner Utilities", () => {
  it("extracts signed QR tokens, human-readable ticket codes, and URL query tokens cleanly", () => {
    const signed = "QR-9F3K2L.a8b9c0d1e2f30123456789abcdef0123";
    expect(extractQrTokenFromScan(signed)).toBe(signed);
    expect(extractQrTokenFromScan("  QR-9F3K2L  ")).toBe("QR-9F3K2L");
    expect(
      extractQrTokenFromScan(`https://printxads.lk/checkin?qrToken=${encodeURIComponent(signed)}`),
    ).toBe(signed);
    expect(extractQrTokenFromScan("")).toBeNull();
    expect(extractQrTokenFromScan("not a valid token with spaces!!")).toBeNull();
  });

  it("debounces repeated camera frames of the same QR code within the cooldown window", () => {
    const tracker = new ScanCooldownTracker(3000);
    expect(tracker.shouldProcess("QR-1001", 1000)).toBe(true);
    expect(tracker.shouldProcess("QR-1001", 1500)).toBe(false);
    expect(tracker.shouldProcess("QR-1002", 1600)).toBe(true);
    expect(tracker.shouldProcess("QR-1001", 4100)).toBe(true);
  });
});
