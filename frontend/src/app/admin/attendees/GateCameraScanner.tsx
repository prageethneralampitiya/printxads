"use client";

import { useEffect, useRef, useState } from "react";
import { extractQrTokenFromScan, ScanCooldownTracker } from "@/lib/qr-scanner";

interface BarcodeDetectionResult {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect(source: ImageBitmapSource): Promise<BarcodeDetectionResult[]>;
}

type BarcodeDetectorConstructor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorInstance;

function getBarcodeDetectorCtor(): BarcodeDetectorConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor };
  return win.BarcodeDetector ?? null;
}

export function GateCameraScanner({
  onDetected,
  disabled,
}: {
  onDetected: (qrToken: string) => Promise<void> | void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [detectorSupported, setDetectorSupported] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cooldownRef = useRef(new ScanCooldownTracker(3500));

  function stopStream() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }

  useEffect(() => {
    if (!open) {
      stopStream();
      return;
    }

    let active = true;
    let rafTimer: ReturnType<typeof setTimeout> | null = null;
    setCameraError("");

    const Detector = getBarcodeDetectorCtor();
    if (!Detector) {
      setDetectorSupported(false);
    } else {
      setDetectorSupported(true);
    }

    const detector = Detector ? new Detector({ formats: ["qr_code"] }) : null;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera access is not available in this browser or non-HTTPS context.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const scanFrame = async () => {
          if (!active) return;
          if (
            detector &&
            videoRef.current &&
            videoRef.current.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
            !disabled
          ) {
            try {
              const codes = await detector.detect(videoRef.current);
              for (const item of codes) {
                const token = item.rawValue ? extractQrTokenFromScan(item.rawValue) : null;
                if (token && cooldownRef.current.shouldProcess(token)) {
                  await onDetected(token);
                  break;
                }
              }
            } catch {
              // Ignore transient frame decode errors
            }
          }
          if (active) {
            rafTimer = setTimeout(() => {
              void scanFrame();
            }, 250);
          }
        };

        if (detector) {
          void scanFrame();
        }
      } catch (err) {
        setCameraError(
          err instanceof Error
            ? err.message
            : "Camera permission denied. Allow camera access or paste the ticket code manually.",
        );
      }
    }

    void startCamera();

    return () => {
      active = false;
      if (rafTimer) clearTimeout(rafTimer);
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function handlePhotoScan(file: File | undefined) {
    if (!file) return;
    setCameraError("");
    const Detector = getBarcodeDetectorCtor();
    if (!Detector) {
      setCameraError(
        "Built-in QR decoding is not supported on this browser. Use Chrome/Edge on Android/Desktop or a hardware scanner.",
      );
      return;
    }
    try {
      const detector = new Detector({ formats: ["qr_code"] });
      const bitmap = await createImageBitmap(file);
      const results = await detector.detect(bitmap);
      bitmap.close();
      const firstRaw = results[0]?.rawValue;
      const token = firstRaw ? extractQrTokenFromScan(firstRaw) : null;
      if (!token) {
        setCameraError("No valid ticket QR code found in that image.");
        return;
      }
      await onDetected(token);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : "Could not decode QR image.");
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            open
              ? "bg-red-600 text-white hover:bg-red-700"
              : "border border-slate-300 bg-slate-900 text-white hover:bg-slate-800"
          }`}
        >
          {open ? "Close Camera Scanner" : "Open Camera QR Scanner"}
        </button>

        <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
          Scan from QR Photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              void handlePhotoScan(e.target.files?.[0]);
              e.currentTarget.value = "";
            }}
          />
        </label>
      </div>

      {open && (
        <div className="rounded-xl border border-slate-200 bg-slate-950 p-3 text-xs text-white">
          <div className="relative mx-auto aspect-video max-w-md overflow-hidden rounded-lg bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-6 rounded-xl border-2 border-emerald-400/70" />
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-300">
            Point the rear camera at the attendee&apos;s ticket QR code — entry verifies automatically against PostgreSQL.
          </p>
          {!detectorSupported && (
            <p className="mt-1 text-center text-[11px] text-amber-300">
              Note: Live BarcodeDetector is unavailable in this browser; use Chrome/Edge or the manual/hardware scanner box.
            </p>
          )}
        </div>
      )}

      {cameraError && (
        <p role="alert" className="text-xs text-red-600">
          {cameraError}
        </p>
      )}
    </div>
  );
}
