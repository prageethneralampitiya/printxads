import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import crypto from "crypto";
import { events as seedEvents, type EventItem } from "@/data/events";
import { getR2Client, isR2Configured } from "@/lib/r2";

export const EVENTS_CONFIG_KEY = "config/events.json";
export const EVENT_BOOKINGS_KEY = "config/event-bookings.json";
export const EVENT_CART_INTEREST_KEY = "config/event-cart-interest.json";
export const CART_INTEREST_TTL_MS = 15 * 60 * 1000; // 15 minutes

export type BookingPaymentMethod = "CARD_SANDBOX" | "BANK_TRANSFER";

export type EventBookingStatus =
  | "WAITING_CONFIRMATION"
  | "PAYMENT_RECEIVED_PENDING_CONFIRM"
  | "CONFIRMED"
  | "REJECTED";

export interface BookedLine {
  tierId: string;
  tierName: string;
  qty: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}

export interface EventBooking {
  id: string;
  idempotencyKey: string;
  eventSlug: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  eventCity: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  paymentMethod: BookingPaymentMethod;
  status: EventBookingStatus;
  lines: BookedLine[];
  totalMinor: number;
  receiptUrl?: string;
  paymentNote?: string;
  ticketIds: string[];
  checkedInTickets?: Record<string, string>;
  createdAt: string;
  confirmedAt?: string;
  rejectedAt?: string;
}

export interface CartInterestSession {
  sessionId: string;
  tiers: Record<string, number>;
  updatedAt: number;
}

// Keyed by eventSlug -> sessionId -> CartInterestSession
export type CartInterestStore = Record<string, Record<string, CartInterestSession>>;

export interface CasVersioned<T> {
  data: T;
  etag: string | null;
}

export interface EventCasStore {
  getWithEtag<T>(key: string): Promise<CasVersioned<T> | null>;
  putWithCas<T>(key: string, data: T, expectedEtag: string | null): Promise<string>;
}

/**
 * In-memory fallback store used when R2 is not configured (e.g. unit tests or local without R2).
 * Maintains real ETag version counters so CAS/OCC conflict detection works identically to R2.
 */
export class MemoryCasStore implements EventCasStore {
  private map = new Map<string, { json: string; etag: string }>();

  async getWithEtag<T>(key: string): Promise<CasVersioned<T> | null> {
    const entry = this.map.get(key);
    if (!entry) return null;
    return {
      data: JSON.parse(entry.json) as T,
      etag: entry.etag,
    };
  }

  async putWithCas<T>(key: string, data: T, expectedEtag: string | null): Promise<string> {
    const existing = this.map.get(key);
    if (expectedEtag === null) {
      if (existing) {
        const err = new Error("PreconditionFailed: object already exists");
        (err as Error & { name: string }).name = "PreconditionFailed";
        throw err;
      }
    } else if (!existing || existing.etag !== expectedEtag) {
      const err = new Error("PreconditionFailed: ETag mismatch");
      (err as Error & { name: string }).name = "PreconditionFailed";
      throw err;
    }
    const nextEtag = `"mem-${crypto.randomUUID()}"`;
    this.map.set(key, { json: JSON.stringify(data), etag: nextEtag });
    return nextEtag;
  }
}

const globalMemoryStore = new MemoryCasStore();

function isPreconditionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; Code?: string; $metadata?: { httpStatusCode?: number } };
  return (
    e.name === "PreconditionFailed" ||
    e.Code === "PreconditionFailed" ||
    e.$metadata?.httpStatusCode === 412 ||
    e.$metadata?.httpStatusCode === 409
  );
}

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; Code?: string; $metadata?: { httpStatusCode?: number } };
  return e.name === "NoSuchKey" || e.Code === "NoSuchKey" || e.$metadata?.httpStatusCode === 404;
}

/**
 * Cloudflare R2 / S3 CAS adapter implementing CAP Theorem CP (Consistency + Partition Tolerance)
 * via linearizable single-object reads (ETag) and conditional writes (IfMatch / IfNoneMatch).
 */
export const r2CasStore: EventCasStore = {
  async getWithEtag<T>(key: string): Promise<CasVersioned<T> | null> {
    const client = getR2Client();
    try {
      const res = await client.send(
        new GetObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME!,
          Key: key,
        }),
      );
      const text = await res.Body?.transformToString();
      if (!text) return null;
      return {
        data: JSON.parse(text) as T,
        etag: res.ETag ?? null,
      };
    } catch (err) {
      if (isNotFoundError(err)) return null;
      throw err;
    }
  },

  async putWithCas<T>(key: string, data: T, expectedEtag: string | null): Promise<string> {
    const client = getR2Client();
    const res = await client.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: key,
        Body: JSON.stringify(data, null, 2),
        ContentType: "application/json",
        CacheControl: "no-cache",
        ...(expectedEtag ? { IfMatch: expectedEtag } : { IfNoneMatch: "*" }),
      }),
    );
    return res.ETag ?? `"r2-${Date.now()}"`;
  },
};

export function getActiveEventStore(): EventCasStore {
  return isR2Configured() ? r2CasStore : globalMemoryStore;
}

export async function loadEventsWithETag(
  store: EventCasStore = getActiveEventStore(),
): Promise<CasVersioned<EventItem[]>> {
  const existing = await store.getWithEtag<EventItem[]>(EVENTS_CONFIG_KEY);
  if (existing && Array.isArray(existing.data)) {
    return existing;
  }

  // Seed initial events atomically using IfNoneMatch: "*"
  const seeded = structuredClone(seedEvents);
  try {
    const etag = await store.putWithCas(EVENTS_CONFIG_KEY, seeded, null);
    return { data: seeded, etag };
  } catch (err) {
    if (isPreconditionError(err)) {
      const retry = await store.getWithEtag<EventItem[]>(EVENTS_CONFIG_KEY);
      if (retry) return retry;
    }
    throw err;
  }
}

export async function loadEventBySlug(
  slug: string,
  store: EventCasStore = getActiveEventStore(),
): Promise<EventItem | null> {
  const { data } = await loadEventsWithETag(store);
  return data.find((ev) => ev.slug === slug) ?? null;
}

export async function loadBookingsWithETag(
  store: EventCasStore = getActiveEventStore(),
): Promise<CasVersioned<EventBooking[]>> {
  const existing = await store.getWithEtag<EventBooking[]>(EVENT_BOOKINGS_KEY);
  if (existing && Array.isArray(existing.data)) {
    return existing;
  }
  const empty: EventBooking[] = [];
  try {
    const etag = await store.putWithCas(EVENT_BOOKINGS_KEY, empty, null);
    return { data: empty, etag };
  } catch (err) {
    if (isPreconditionError(err)) {
      const retry = await store.getWithEtag<EventBooking[]>(EVENT_BOOKINGS_KEY);
      if (retry) return retry;
    }
    throw err;
  }
}

export interface CommitBookingInput {
  idempotencyKey: string;
  eventSlug: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  paymentMethod: BookingPaymentMethod;
  quantities: Record<string, number>;
  receiptUrl?: string;
  paymentNote?: string;
}

export type CommitBookingResult =
  | { ok: true; booking: EventBooking; event: EventItem; deduplicated: boolean }
  | {
      ok: false;
      code: "EVENT_NOT_FOUND" | "INVALID_QUANTITY" | "INSUFFICIENT_TICKETS" | "CONCURRENCY_CONFLICT";
      message: string;
    };

const MAX_CAS_RETRIES = 8;

/**
 * ACID + CAP (CP Optimistic Concurrency Control) ticket booking transaction.
 *
 * - Atomicity: All requested tiers are validated and decremented together in a single CAS write.
 *   If any tier lacks remaining tickets, zero tiers are decremented.
 * - Consistency: `available` never goes below 0; per-order max is enforced.
 * - Isolation: Compare-And-Swap (`IfMatch: etag`) rejects concurrent modifications on the
 *   last ticket(s), forcing a fresh linearizable read and aborting cleanly if sold out.
 * - Durability: Persisted to Cloudflare R2 JSON objects before returning success.
 */
export async function commitTicketBookingTransaction(
  input: CommitBookingInput,
  store: EventCasStore = getActiveEventStore(),
): Promise<CommitBookingResult> {
  // 1. Idempotency check
  const initialBookings = await loadBookingsWithETag(store);
  const existingBooking = initialBookings.data.find(
    (b) => b.idempotencyKey === input.idempotencyKey,
  );
  if (existingBooking) {
    const { data: events } = await loadEventsWithETag(store);
    const ev = events.find((e) => e.slug === existingBooking.eventSlug);
    if (ev) {
      return { ok: true, booking: existingBooking, event: ev, deduplicated: true };
    }
  }

  let bookedLines: BookedLine[] = [];
  let updatedEvent: EventItem | null = null;

  // 2. CAS loop on Events inventory (CP consistency for last-ticket race prevention)
  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const { data: events, etag } = await loadEventsWithETag(store);
    const eventIdx = events.findIndex((e) => e.slug === input.eventSlug);
    if (eventIdx === -1) {
      return { ok: false, code: "EVENT_NOT_FOUND", message: "Event not found." };
    }

    const foundEvent = events[eventIdx];
    if (!foundEvent) {
      return { ok: false, code: "EVENT_NOT_FOUND", message: "Event not found." };
    }
    const targetEvent = structuredClone(foundEvent);
    const nextLines: BookedLine[] = [];
    let totalRequested = 0;

    for (const tier of targetEvent.tiers) {
      const qty = Math.floor(Number(input.quantities[tier.id] ?? 0));
      if (qty <= 0) continue;
      totalRequested += qty;
      if (qty > tier.perOrderMax) {
        return {
          ok: false,
          code: "INVALID_QUANTITY",
          message: `Maximum ${tier.perOrderMax} tickets allowed per order for ${tier.name}.`,
        };
      }
      if (tier.available < qty) {
        return {
          ok: false,
          code: "INSUFFICIENT_TICKETS",
          message:
            tier.available === 0
              ? `Sorry, ${tier.name} just sold out to another buyer.`
              : `Only ${tier.available} ${tier.name} ticket(s) remaining.`,
        };
      }
      tier.available -= qty;
      nextLines.push({
        tierId: tier.id,
        tierName: tier.name,
        qty,
        unitPriceMinor: tier.priceMinor,
        lineTotalMinor: tier.priceMinor * qty,
      });
    }

    if (totalRequested === 0 || nextLines.length === 0) {
      return { ok: false, code: "INVALID_QUANTITY", message: "Select at least one ticket." };
    }

    const nextEvents = [...events];
    nextEvents[eventIdx] = targetEvent;

    try {
      await store.putWithCas(EVENTS_CONFIG_KEY, nextEvents, etag);
      bookedLines = nextLines;
      updatedEvent = targetEvent;
      break;
    } catch (err) {
      if (isPreconditionError(err)) {
        // Concurrent buyer modified inventory — retry with fresh ETag
        continue;
      }
      throw err;
    }
  }

  if (!updatedEvent) {
    return {
      ok: false,
      code: "CONCURRENCY_CONFLICT",
      message: "High demand on the last tickets. Please try again.",
    };
  }

  // 3. Persist booking record atomically via CAS loop
  const totalMinor = bookedLines.reduce((sum, l) => sum + l.lineTotalMinor, 0);
  const booking: EventBooking = {
    id: `BKG-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    idempotencyKey: input.idempotencyKey,
    eventSlug: updatedEvent.slug,
    eventTitle: updatedEvent.title,
    eventDate: updatedEvent.date,
    eventVenue: updatedEvent.venue,
    eventCity: updatedEvent.city,
    buyerName: input.buyerName.trim(),
    buyerEmail: input.buyerEmail.trim(),
    buyerPhone: input.buyerPhone.trim(),
    paymentMethod: input.paymentMethod,
    status:
      input.paymentMethod === "CARD_SANDBOX"
        ? "PAYMENT_RECEIVED_PENDING_CONFIRM"
        : "WAITING_CONFIRMATION",
    lines: bookedLines,
    totalMinor,
    receiptUrl: input.receiptUrl,
    paymentNote: input.paymentNote,
    ticketIds: [],
    createdAt: new Date().toISOString(),
  };

  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const { data: bookings, etag } = await loadBookingsWithETag(store);
    const dup = bookings.find((b) => b.idempotencyKey === input.idempotencyKey);
    if (dup) {
      return { ok: true, booking: dup, event: updatedEvent, deduplicated: true };
    }
    const nextBookings = [booking, ...bookings];
    try {
      await store.putWithCas(EVENT_BOOKINGS_KEY, nextBookings, etag);
      return { ok: true, booking, event: updatedEvent, deduplicated: false };
    } catch (err) {
      if (isPreconditionError(err)) continue;
      throw err;
    }
  }

  return {
    ok: false,
    code: "CONCURRENCY_CONFLICT",
    message: "Booking ledger busy. Please retry.",
  };
}

export function generateUniqueTicketIds(eventSlug: string, totalQty: number): string[] {
  const prefix = eventSlug
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase() || "EVNT";
  const batch = crypto.randomBytes(3).toString("hex").toUpperCase();
  const ids: string[] = [];
  for (let i = 1; i <= totalQty; i++) {
    ids.push(`PX-${prefix}-${batch}-${String(i).padStart(2, "0")}`);
  }
  return ids;
}

export async function confirmEventBookingTransaction(
  bookingId: string,
  store: EventCasStore = getActiveEventStore(),
): Promise<{ ok: true; booking: EventBooking } | { ok: false; message: string }> {
  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const { data: bookings, etag } = await loadBookingsWithETag(store);
    const idx = bookings.findIndex((b) => b.id === bookingId);
    if (idx === -1) {
      return { ok: false, message: "Booking not found." };
    }

    const current = bookings[idx];
    if (!current) {
      return { ok: false, message: "Booking not found." };
    }
    if (current.status === "CONFIRMED" && current.ticketIds.length > 0) {
      return { ok: true, booking: current };
    }
    if (current.status === "REJECTED") {
      return { ok: false, message: "Rejected bookings cannot be confirmed." };
    }

    const totalQty = current.lines.reduce((s, l) => s + l.qty, 0);
    const ticketIds =
      current.ticketIds.length > 0
        ? current.ticketIds
        : generateUniqueTicketIds(current.eventSlug, totalQty);

    const updated: EventBooking = {
      ...current,
      status: "CONFIRMED",
      ticketIds,
      confirmedAt: new Date().toISOString(),
    };

    const next = [...bookings];
    next[idx] = updated;
    try {
      await store.putWithCas(EVENT_BOOKINGS_KEY, next, etag);
      return { ok: true, booking: updated };
    } catch (err) {
      if (isPreconditionError(err)) continue;
      throw err;
    }
  }
  return { ok: false, message: "Could not confirm booking due to concurrent updates." };
}

export async function rejectEventBookingTransaction(
  bookingId: string,
  store: EventCasStore = getActiveEventStore(),
): Promise<{ ok: true; booking: EventBooking } | { ok: false; message: string }> {
  let target: EventBooking | null = null;

  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const { data: bookings, etag } = await loadBookingsWithETag(store);
    const idx = bookings.findIndex((b) => b.id === bookingId);
    if (idx === -1) return { ok: false, message: "Booking not found." };

    const current = bookings[idx];
    if (!current) return { ok: false, message: "Booking not found." };
    if (current.status === "REJECTED") {
      return { ok: true, booking: current };
    }

    const updated: EventBooking = {
      ...current,
      status: "REJECTED",
      rejectedAt: new Date().toISOString(),
    };
    const next = [...bookings];
    next[idx] = updated;
    try {
      await store.putWithCas(EVENT_BOOKINGS_KEY, next, etag);
      target = updated;
      break;
    } catch (err) {
      if (isPreconditionError(err)) continue;
      throw err;
    }
  }

  if (!target) {
    return { ok: false, message: "Could not reject booking due to concurrent updates." };
  }

  // Restore ticket availability atomically
  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const { data: events, etag } = await loadEventsWithETag(store);
    const evIdx = events.findIndex((e) => e.slug === target!.eventSlug);
    if (evIdx === -1) break;
    const evFound = events[evIdx];
    if (!evFound) break;
    const evCopy = structuredClone(evFound);
    for (const line of target.lines) {
      const tier = evCopy.tiers.find((t) => t.id === line.tierId);
      if (tier) tier.available += line.qty;
    }
    const nextEvents = [...events];
    nextEvents[evIdx] = evCopy;
    try {
      await store.putWithCas(EVENTS_CONFIG_KEY, nextEvents, etag);
      break;
    } catch (err) {
      if (isPreconditionError(err)) continue;
      throw err;
    }
  }

  return { ok: true, booking: target };
}

export async function createOrUpdateR2Event(
  eventInput: EventItem,
  store: EventCasStore = getActiveEventStore(),
): Promise<EventItem[]> {
  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const { data: events, etag } = await loadEventsWithETag(store);
    const idx = events.findIndex((e) => e.slug === eventInput.slug);
    const next = [...events];
    if (idx >= 0) {
      next[idx] = eventInput;
    } else {
      next.unshift(eventInput);
    }
    try {
      await store.putWithCas(EVENTS_CONFIG_KEY, next, etag);
      return next;
    } catch (err) {
      if (isPreconditionError(err)) continue;
      throw err;
    }
  }
  throw new Error("Could not save event due to concurrent modifications.");
}

export function pruneAndSummarizeCartInterest(
  storeData: CartInterestStore,
  slug: string,
  excludeSessionId?: string,
  now = Date.now(),
): Record<string, { customers: number; tickets: number }> {
  const eventSessions = storeData[slug] ?? {};
  const summary: Record<string, { customers: number; tickets: number }> = {};

  for (const [sid, entry] of Object.entries(eventSessions)) {
    if (now - entry.updatedAt > CART_INTEREST_TTL_MS) continue;
    if (excludeSessionId && sid === excludeSessionId) continue;

    for (const [tierId, qty] of Object.entries(entry.tiers)) {
      if (!qty || qty <= 0) continue;
      if (!summary[tierId]) summary[tierId] = { customers: 0, tickets: 0 };
      summary[tierId].customers += 1;
      summary[tierId].tickets += qty;
    }
  }
  return summary;
}

export async function updateCartInterest(
  slug: string,
  sessionId: string,
  tiers: Record<string, number>,
  store: EventCasStore = getActiveEventStore(),
): Promise<Record<string, { customers: number; tickets: number }>> {
  const now = Date.now();
  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const existing = await store.getWithEtag<CartInterestStore>(EVENT_CART_INTEREST_KEY);
    const data: CartInterestStore = existing?.data ? structuredClone(existing.data) : {};

    // Prune stale sessions across all events
    for (const evSlug of Object.keys(data)) {
      const sessions = data[evSlug];
      if (!sessions) continue;
      for (const sid of Object.keys(sessions)) {
        const entry = sessions[sid];
        if (entry && now - entry.updatedAt > CART_INTEREST_TTL_MS) {
          delete sessions[sid];
        }
      }
    }

    if (!data[slug]) data[slug] = {};
    const hasPositive = Object.values(tiers).some((q) => q > 0);
    if (hasPositive) {
      data[slug][sessionId] = { sessionId, tiers, updatedAt: now };
    } else {
      delete data[slug][sessionId];
    }

    try {
      await store.putWithCas(EVENT_CART_INTEREST_KEY, data, existing?.etag ?? null);
      return pruneAndSummarizeCartInterest(data, slug, sessionId, now);
    } catch (err) {
      if (isPreconditionError(err)) continue;
      throw err;
    }
  }
  return {};
}

export async function getCartInterest(
  slug: string,
  excludeSessionId?: string,
  store: EventCasStore = getActiveEventStore(),
): Promise<Record<string, { customers: number; tickets: number }>> {
  const existing = await store.getWithEtag<CartInterestStore>(EVENT_CART_INTEREST_KEY);
  if (!existing?.data) return {};
  return pruneAndSummarizeCartInterest(existing.data, slug, excludeSessionId);
}

export async function checkInTicketTransaction(
  bookingId: string,
  ticketId: string,
  store: EventCasStore = getActiveEventStore(),
): Promise<{ ok: true; booking: EventBooking } | { ok: false; message: string }> {
  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const { data: bookings, etag } = await loadBookingsWithETag(store);
    const idx = bookings.findIndex((b) => b.id === bookingId);
    if (idx === -1) return { ok: false, message: "Booking not found." };
    const current = bookings[idx];
    if (!current || current.status !== "CONFIRMED") {
      return { ok: false, message: "Only confirmed bookings can be checked in." };
    }
    if (!current.ticketIds.includes(ticketId)) {
      return { ok: false, message: "Ticket ID not found on this booking." };
    }
    const existingMap = current.checkedInTickets ?? {};
    if (existingMap[ticketId]) {
      return { ok: true, booking: current };
    }
    const updated: EventBooking = {
      ...current,
      checkedInTickets: {
        ...existingMap,
        [ticketId]: new Date().toISOString(),
      },
    };
    const next = [...bookings];
    next[idx] = updated;
    try {
      await store.putWithCas(EVENT_BOOKINGS_KEY, next, etag);
      return { ok: true, booking: updated };
    } catch (err) {
      if (isPreconditionError(err)) continue;
      throw err;
    }
  }
  return { ok: false, message: "Could not check in ticket due to concurrent updates." };
}

export async function updateEventTiersTransaction(
  eventSlug: string,
  tiers: EventItem["tiers"],
  store: EventCasStore = getActiveEventStore(),
): Promise<{ ok: true; events: EventItem[] } | { ok: false; message: string }> {
  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const { data: events, etag } = await loadEventsWithETag(store);
    const idx = events.findIndex((e) => e.slug === eventSlug);
    if (idx === -1) return { ok: false, message: "Event not found." };
    const existing = events[idx];
    if (!existing) return { ok: false, message: "Event not found." };
    const next = [...events];
    next[idx] = { ...existing, tiers };
    try {
      await store.putWithCas(EVENTS_CONFIG_KEY, next, etag);
      return { ok: true, events: next };
    } catch (err) {
      if (isPreconditionError(err)) continue;
      throw err;
    }
  }
  return { ok: false, message: "Could not update tiers due to concurrent updates." };
}

export function normalizeWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `94${digits.slice(1)}`;
  }
  if (digits.startsWith("7") && digits.length === 9) {
    return `94${digits}`;
  }
  return digits;
}

export function buildWhatsAppConfirmUrl(booking: EventBooking): string {
  const phone = normalizeWhatsAppPhone(booking.buyerPhone);
  const ticketSummary = booking.lines
    .map((l) => `- ${l.tierName} x ${l.qty}`)
    .join("\n");
  const idsText = booking.ticketIds.join(", ");
  const totalLkr = `LKR ${(booking.totalMinor / 100).toLocaleString("en-LK")}`;
  const eventDate = new Date(booking.eventDate).toLocaleString("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const message = [
    `Hello ${booking.buyerName},`,
    ``,
    `Your event ticket booking with *PRINT X ADS.LK* is *CONFIRMED*!`,
    ``,
    `*Event:* ${booking.eventTitle}`,
    `*Date:* ${eventDate}`,
    `*Venue:* ${booking.eventVenue}, ${booking.eventCity}`,
    `*Booking Ref:* ${booking.id}`,
    `*Unique Ticket ID(s):* ${idsText}`,
    ``,
    `*Tickets:*`,
    ticketSummary,
    `*Total Paid:* ${totalLkr}`,
    ``,
    `Please present your Unique Ticket ID(s) at the entrance. Thank you!`,
  ].join("\n");

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
