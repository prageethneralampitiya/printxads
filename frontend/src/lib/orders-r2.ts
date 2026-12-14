import { getActiveEventStore, normalizeWhatsAppPhone, type CasVersioned } from "@/lib/events-r2";
import type { InvitePlatformState } from "@/lib/invite-platform-store";

export const PRINT_ORDERS_KEY = "config/print-orders.json";
export const INVITATIONS_KEY = "config/invitation-orders.json";

export interface StoredPrintOrder {
  reference: string;
  customerName?: string;
  email: string;
  phone?: string;
  productName: string;
  quantity: number;
  totalMinor: number;
  status: string;
  paymentMethod?: string;
  deliveryMethod?: string;
  createdAt: string;
}

export interface StoredInvitationOrder {
  id: string;
  slug?: string;
  templateId: string;
  templateLabel: string;
  coupleTitle: string;
  eventDate: string;
  venue: string;
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  feeMinor?: number;
  paymentMethod?: "CARD_SANDBOX" | "BANK_TRANSFER";
  paymentStatus?: "WAITING_CONFIRMATION" | "CONFIRMED" | "REJECTED";
  receiptUrl?: string;
  guestCount: number;
  acceptedCount: number;
  pendingCount: number;
  status: "PUBLISHED" | "DRAFT_REQUEST";
  snapshot?: InvitePlatformState;
  createdAt: string;
  confirmedAt?: string;
}

export async function loadListWithETag<T>(key: string): Promise<CasVersioned<T[]>> {
  const store = getActiveEventStore();
  const existing = await store.getWithEtag<T[]>(key);
  if (existing && Array.isArray(existing.data)) {
    return existing;
  }
  const empty: T[] = [];
  try {
    const etag = await store.putWithCas(key, empty, null);
    return { data: empty, etag };
  } catch {
    const retry = await store.getWithEtag<T[]>(key);
    if (retry && Array.isArray(retry.data)) return retry;
    return { data: empty, etag: null };
  }
}

export function buildInvitationConfirmWhatsAppUrl(
  inv: StoredInvitationOrder,
  origin?: string,
): string {
  const phone = normalizeWhatsAppPhone(inv.buyerPhone || "");
  const base = origin ? origin.replace(/\/+$/, "") : "";
  const inviteUrl = inv.slug ? `${base}/i/${inv.slug}` : `${base}/invitations/studio`;
  const msg = [
    `Hello ${inv.buyerName || "Customer"},`,
    ``,
    `Your E-Invitation template payment with *PRINT X ADS.LK* is *CONFIRMED*!`,
    ``,
    `*Template:* ${inv.templateLabel}`,
    `*Couple / Hosts:* ${inv.coupleTitle}`,
    `*Booking Ref:* ${inv.id}`,
    `*Your Unique Invitation Link:* ${inviteUrl}`,
    ``,
    `You can now add unlimited guests and share personalized WhatsApp invites from your Invitation Studio. Thank you!`,
  ].join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export async function loadInvitationBySlug(slug: string): Promise<StoredInvitationOrder | null> {
  const { data } = await loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY);
  return data.find((i) => i.slug === slug) ?? null;
}
