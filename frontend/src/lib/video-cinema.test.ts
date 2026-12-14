import { describe, expect, it } from "vitest";
import { INVITATION_TEMPLATES } from "@/data/invitation-templates";
import {
  DEFAULT_VIDEO_CINEMA_CONFIG,
  VIDEO_CINEMA_THEMES,
} from "@/data/video-cinema-themes";

describe("Video Cinema invitation templates & config", () => {
  it("exposes featured video-cinema templates in the public catalog", () => {
    const cinemaTemplates = INVITATION_TEMPLATES.filter((t) => t.layoutStyle === "video-cinema");
    expect(cinemaTemplates.length).toBeGreaterThanOrEqual(4);
    for (const tpl of cinemaTemplates) {
      expect(tpl.cinemaThemeId).toBeDefined();
      expect(VIDEO_CINEMA_THEMES[tpl.cinemaThemeId!]).toBeDefined();
      expect(tpl.priceMinor).toBeGreaterThan(0);
    }
  });

  it("defines complete theme tokens for all 9 cinema themes", () => {
    const ids = Object.keys(VIDEO_CINEMA_THEMES);
    expect(ids).toEqual([
      "luxury-envelope-video",
      "royal-kandyan-kiss",
      "perfect-kiss",
      "church-arrival",
      "royal-arrival",
      "ariya-pearl",
      "golden-poruwa",
      "emerald-nikah",
      "midnight-film",
      "ivory-archway-doors",
      "emerald-mihrab-nikah",
      "marigold-mandapam",
      "lucky-date-slot",
    ]);
    expect(VIDEO_CINEMA_THEMES["luxury-envelope-video"].videoSrc).toContain(
      "/invitations-media/golden-doorway-arrival/video.mp4",
    );
    expect(VIDEO_CINEMA_THEMES["luxury-envelope-video"].audioSrc).toContain(
      "/invitations-media/golden-doorway-arrival/audio.mp3",
    );
    expect(VIDEO_CINEMA_THEMES["royal-kandyan-kiss"].videoSrc).toContain(
      "/invitations-media/royal-kandyan-kiss/video.mp4",
    );
    expect(VIDEO_CINEMA_THEMES["royal-kandyan-kiss"].audioSrc).toContain(
      "/invitations-media/royal-kandyan-kiss/audio.mp3",
    );
    expect(VIDEO_CINEMA_THEMES["royal-kandyan-kiss"].overlayLayout).toBe("highlight-center");
    expect(VIDEO_CINEMA_THEMES["perfect-kiss"].videoSrc).toContain(
      "/invitations-media/perfect-kiss/video.mp4",
    );
    expect(VIDEO_CINEMA_THEMES["perfect-kiss"].audioSrc).toContain(
      "/invitations-media/perfect-kiss/audio.mp3",
    );
    expect(VIDEO_CINEMA_THEMES["perfect-kiss"].overlayLayout).toBe("highlight-center");
    expect(VIDEO_CINEMA_THEMES["royal-arrival"].hasScrollStory).toBe(true);
    expect(VIDEO_CINEMA_THEMES["church-arrival"].storyCoupleImg).toContain("/images/invitations/story-couple.jpg");
    for (const theme of Object.values(VIDEO_CINEMA_THEMES)) {
      expect(theme.pageBg).toMatch(/^#/);
      expect(theme.accent).toMatch(/^#/);
      expect(theme.sealRing).toMatch(/^#/);
    }
  });

  it("provides valid defaults for customizable video-cinema config", () => {
    expect(DEFAULT_VIDEO_CINEMA_CONFIG.enableScratchDate).toBe(true);
    expect(DEFAULT_VIDEO_CINEMA_CONFIG.enablePetals).toBe(true);
    expect(DEFAULT_VIDEO_CINEMA_CONFIG.paletteSwatches.length).toBe(5);
    for (const hex of DEFAULT_VIDEO_CINEMA_CONFIG.paletteSwatches) {
      expect(hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});
