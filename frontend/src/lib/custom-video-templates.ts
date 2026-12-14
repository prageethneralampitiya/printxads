import { getActiveEventStore, type CasVersioned } from "@/lib/events-r2";
import type { InvitationCategory } from "@/data/invitation-templates";

export const CUSTOM_VIDEO_TEMPLATES_KEY = "config/invitation-video-templates.json";

export interface CustomVideoTemplate {
  id: string;
  name: string;
  tagline: string;
  category: InvitationCategory;
  priceMinor: number;
  videoUrl: string;
  audioUrl?: string;
  posterUrl?: string;
  stopAtSec: number;
  playbackRate: number;
  hasKissScene?: boolean;
  noKissStopAtSec?: number;
  isLight: boolean;
  accentHex: string;
  createdAt: string;
}

export async function loadCustomVideoTemplatesWithETag(): Promise<
  CasVersioned<CustomVideoTemplate[]>
> {
  const store = getActiveEventStore();
  const existing = await store.getWithEtag<CustomVideoTemplate[]>(CUSTOM_VIDEO_TEMPLATES_KEY);
  if (existing && Array.isArray(existing.data)) {
    return existing;
  }
  const empty: CustomVideoTemplate[] = [];
  try {
    const etag = await store.putWithCas(CUSTOM_VIDEO_TEMPLATES_KEY, empty, null);
    return { data: empty, etag };
  } catch {
    const retry = await store.getWithEtag<CustomVideoTemplate[]>(CUSTOM_VIDEO_TEMPLATES_KEY);
    if (retry && Array.isArray(retry.data)) return retry;
    return { data: empty, etag: null };
  }
}

export async function saveCustomVideoTemplate(
  tpl: CustomVideoTemplate,
): Promise<CustomVideoTemplate[]> {
  const store = getActiveEventStore();
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, etag } = await loadCustomVideoTemplatesWithETag();
    const filtered = data.filter((t) => t.id !== tpl.id);
    const next = [tpl, ...filtered];
    try {
      await store.putWithCas(CUSTOM_VIDEO_TEMPLATES_KEY, next, etag);
      return next;
    } catch {
      continue;
    }
  }
  throw new Error("Could not save video template due to concurrent update.");
}

export async function deleteCustomVideoTemplate(id: string): Promise<CustomVideoTemplate[]> {
  const store = getActiveEventStore();
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, etag } = await loadCustomVideoTemplatesWithETag();
    const next = data.filter((t) => t.id !== id);
    try {
      await store.putWithCas(CUSTOM_VIDEO_TEMPLATES_KEY, next, etag);
      return next;
    } catch {
      continue;
    }
  }
  throw new Error("Could not delete video template due to concurrent update.");
}
