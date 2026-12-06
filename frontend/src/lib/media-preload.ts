"use client";

import { VIDEO_CINEMA_THEMES, type VideoCinemaThemeId } from "@/data/video-cinema-themes";

const warmedUrls = new Set<string>();
let swRegistered = false;

/** Register the cache-first Service Worker for R2 invitation media once per session. */
export function registerMediaCacheWorker(): void {
  if (typeof window === "undefined" || swRegistered) return;
  if (!("serviceWorker" in navigator)) return;
  swRegistered = true;
  navigator.serviceWorker.register("/sw-media-cache.js").catch(() => {
    swRegistered = false;
  });
}

function warmImage(url: string): void {
  if (!url || warmedUrls.has(url)) return;
  warmedUrls.add(url);
  const img = new window.Image();
  img.src = url;
}

function warmMediaUrl(url: string): void {
  if (!url || warmedUrls.has(url)) return;
  warmedUrls.add(url);
  // Background low-priority fetch populates browser & Service Worker cache
  void fetch(url, { mode: "cors", credentials: "omit" }).catch(() => {
    warmedUrls.delete(url);
  });
}

/** Preload a specific Video Cinema theme's video, audio, and backdrop images. */
export function preloadInvitationTheme(themeId: VideoCinemaThemeId): void {
  if (typeof window === "undefined") return;
  const theme = VIDEO_CINEMA_THEMES[themeId];
  if (!theme) return;
  if (theme.openingBackdropImg) warmImage(theme.openingBackdropImg);
  if (theme.heroBackdropImg) warmImage(theme.heroBackdropImg);
  if (theme.storyCoupleImg) warmImage(theme.storyCoupleImg);
  if (theme.videoSrc) warmMediaUrl(theme.videoSrc);
  if (theme.audioSrc) warmMediaUrl(theme.audioSrc);
}

/** Preload featured video-cinema themes quietly in the background on /invitations. */
export function preloadFeaturedInvitationMedia(): void {
  if (typeof window === "undefined") return;
  registerMediaCacheWorker();
  const featured: VideoCinemaThemeId[] = [
    "luxury-envelope-video",
    "royal-kandyan-kiss",
    "perfect-kiss",
  ];
  const timer = window.setTimeout(() => {
    featured.forEach((id) => preloadInvitationTheme(id));
  }, 600);
  void timer;
}
