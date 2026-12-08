import { NextResponse } from "next/server";
import crypto from "crypto";
import { getAdminSession } from "@/lib/admin-auth";
import { sendBrevoEmail } from "@/lib/brevo";
import { getActiveEventStore } from "@/lib/events-r2";
import type { GuestItem, InvitePlatformState } from "@/lib/invite-platform-store";
import {
  buildInvitationConfirmWhatsAppUrl,
  INVITATIONS_KEY,
  loadInvitationBySlug,
  loadListWithETag,
  PRINT_ORDERS_KEY,
  type StoredInvitationOrder,
  type StoredPrintOrder,
} from "@/lib/orders-r2";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const ref = searchParams.get("ref");

    if (slug) {
      const inv = await loadInvitationBySlug(slug);
      if (!inv) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
      return NextResponse.json(
        {
          invitation: {
            id: inv.id,
            slug: inv.slug,
            coupleTitle: inv.coupleTitle,
            paymentStatus: inv.paymentStatus,
            snapshot: inv.snapshot ? { ...inv.snapshot, receiptUrl: undefined } : undefined,
          },
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (ref) {
      const { data } = await loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY);
      const inv = data.find((i) => i.id === ref);
      if (!inv) return NextResponse.json({ error: "Invitation booking not found" }, { status: 404 });
      return NextResponse.json(
        {
          invitation: {
            id: inv.id,
            slug: inv.slug,
            paymentStatus: inv.paymentStatus,
          },
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
    }

    const [printRes, invRes] = await Promise.all([
      loadListWithETag<StoredPrintOrder>(PRINT_ORDERS_KEY),
      loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY),
    ]);
    return NextResponse.json(
      {
        printOrders: printRes.data,
        invitations: invRes.data,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load orders store" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const store = getActiveEventStore();
    const origin = req.headers.get("origin") || "";
    const body = (await req.json()) as {
      type?: string;
      order?: StoredPrintOrder;
      invitation?: StoredInvitationOrder;
      checkout?: {
        templateId: string;
        templateLabel: string;
        coupleTitle: string;
        eventDate: string;
        venue: string;
        buyerName: string;
        buyerEmail: string;
        buyerPhone: string;
        feeMinor: number;
        paymentMethod: "CARD_SANDBOX" | "BANK_TRANSFER";
        cardSandboxOutcome?: "SUCCESS" | "FAILED";
        receiptUrl?: string;
        snapshot: InvitePlatformState;
      };
      invitationId?: string;
      slug?: string;
      guests?: GuestItem[];
      guestToken?: string;
      rsvp?: "ACCEPTED" | "DECLINED";
    };

    if (body.type === "print_order" && body.order) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, etag } = await loadListWithETag<StoredPrintOrder>(PRINT_ORDERS_KEY);
        const filtered = data.filter((o) => o.reference !== body.order!.reference);
        const next = [body.order, ...filtered].slice(0, 200);
        try {
          await store.putWithCas(PRINT_ORDERS_KEY, next, etag);
          return NextResponse.json({ ok: true, printOrders: next });
        } catch {
          continue;
        }
      }
      return NextResponse.json({ error: "Conflict saving print order" }, { status: 409 });
    }

    if (body.type === "invitation" && body.invitation) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, etag } = await loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY);
        const filtered = data.filter((i) => i.id !== body.invitation!.id);
        const next = [body.invitation, ...filtered].slice(0, 200);
        try {
          await store.putWithCas(INVITATIONS_KEY, next, etag);
          return NextResponse.json({ ok: true, invitations: next });
        } catch {
          continue;
        }
      }
      return NextResponse.json({ error: "Conflict saving invitation" }, { status: 409 });
    }

    if (body.type === "invitation_checkout" && body.checkout) {
      const c = body.checkout;
      if (c.paymentMethod === "CARD_SANDBOX" && c.cardSandboxOutcome === "FAILED") {
        return NextResponse.json(
          {
            ok: false,
            code: "PAYMENT_FAILED",
            error: "Sandbox card payment was not completed. Template fee remains unpaid.",
          },
          { status: 402 },
        );
      }
      if (c.paymentMethod === "BANK_TRANSFER" && !c.receiptUrl) {
        return NextResponse.json(
          { error: "Please upload your bank transfer receipt first." },
          { status: 400 },
        );
      }

      const id = `INV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const baseSlug = c.coupleTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 28);
      const slug = `${baseSlug || "invite"}-${crypto.randomBytes(2).toString("hex")}`;
      const isCardSuccess = c.paymentMethod === "CARD_SANDBOX";
      const paymentStatus = isCardSuccess ? "CONFIRMED" : "WAITING_CONFIRMATION";

      const snapshot: InvitePlatformState = {
        ...c.snapshot,
        publishedSlug: slug,
        bookingRef: id,
        paymentMethod: c.paymentMethod,
        paymentStatus,
        receiptUrl: c.receiptUrl,
      };

      const record: StoredInvitationOrder = {
        id,
        slug,
        templateId: c.templateId,
        templateLabel: c.templateLabel,
        coupleTitle: c.coupleTitle,
        eventDate: c.eventDate,
        venue: c.venue,
        buyerName: c.buyerName,
        buyerEmail: c.buyerEmail,
        buyerPhone: c.buyerPhone,
        feeMinor: c.feeMinor,
        paymentMethod: c.paymentMethod,
        paymentStatus,
        receiptUrl: c.receiptUrl,
        guestCount: c.snapshot.guests.length,
        acceptedCount: c.snapshot.guests.filter((g) => g.rsvp === "ACCEPTED").length,
        pendingCount: c.snapshot.guests.filter((g) => g.rsvp === "PENDING").length,
        status: "PUBLISHED",
        snapshot,
        createdAt: new Date().toISOString(),
        confirmedAt: isCardSuccess ? new Date().toISOString() : undefined,
      };

      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, etag } = await loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY);
        const next = [record, ...data].slice(0, 200);
        try {
          await store.putWithCas(INVITATIONS_KEY, next, etag);
          break;
        } catch {
          continue;
        }
      }

      const liveUrl = origin ? `${origin}/i/${slug}` : `/i/${slug}`;
      if (isCardSuccess) {
        await sendBrevoEmail({
          toEmail: c.buyerEmail,
          toName: c.buyerName,
          subject: `Invitation Unlocked: ${c.coupleTitle} [${id}]`,
          htmlContent: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
              <h2 style="margin:0 0 8px;color:#059669;">E-Invitation Payment Received &amp; Unlocked!</h2>
              <p>Hi <strong>${c.buyerName}</strong>, your template fee (LKR ${(c.feeMinor / 100).toLocaleString("en-LK")}) was received.</p>
              <p><strong>Unique Invitation Link:</strong> <a href="${liveUrl}">${liveUrl}</a></p>
              <p>You can now send unlimited personalized WhatsApp invitations from the Studio.</p>
            </div>
          `,
        });
      } else {
        await sendBrevoEmail({
          toEmail: c.buyerEmail,
          toName: c.buyerName,
          subject: `Invitation Payment Received (Pending Confirmation) [${id}]`,
          htmlContent: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
              <h2 style="margin:0 0 8px;color:#0f172a;">Bank Transfer Receipt Received — Not Yet Confirmed</h2>
              <p>Hi <strong>${c.buyerName}</strong>, we received your invitation template order (<strong>${id}</strong>) for <strong>${c.coupleTitle}</strong>.</p>
              <p><strong>Uploaded Bank Receipt:</strong> <a href="${c.receiptUrl}">${c.receiptUrl}</a></p>
              <p>Once verified by our team, your unique invitation link (<strong>${liveUrl}</strong>) will be unlocked and sent via email &amp; WhatsApp.</p>
            </div>
          `,
        });
      }

      return NextResponse.json({ ok: true, invitation: record });
    }

    if (body.type === "confirm_invitation" && body.invitationId) {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
      }
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, etag } = await loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY);
        const idx = data.findIndex((i) => i.id === body.invitationId);
        if (idx === -1) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
        const cur = data[idx]!;
        const updated: StoredInvitationOrder = {
          ...cur,
          paymentStatus: "CONFIRMED",
          confirmedAt: new Date().toISOString(),
          snapshot: cur.snapshot ? { ...cur.snapshot, paymentStatus: "CONFIRMED" } : cur.snapshot,
        };
        const next = [...data];
        next[idx] = updated;
        try {
          await store.putWithCas(INVITATIONS_KEY, next, etag);
          const whatsappUrl = buildInvitationConfirmWhatsAppUrl(updated, origin);
          if (updated.buyerEmail) {
            const liveUrl = updated.slug ? `${origin}/i/${updated.slug}` : `${origin}/invitations/studio`;
            await sendBrevoEmail({
              toEmail: updated.buyerEmail,
              toName: updated.buyerName,
              subject: `Invitation Confirmed & Unlocked [${updated.id}]`,
              htmlContent: `
                <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
                  <h2 style="color:#059669;">Your E-Invitation Is Confirmed!</h2>
                  <p>Hi <strong>${updated.buyerName || "Customer"}</strong>, your bank transfer for <strong>${updated.coupleTitle}</strong> has been confirmed.</p>
                  <p><strong>Unique Invitation Link:</strong> <a href="${liveUrl}">${liveUrl}</a></p>
                  <p>You can now add unlimited guests and share personalized WhatsApp invites.</p>
                </div>
              `,
            });
          }
          return NextResponse.json({ ok: true, invitation: updated, whatsappUrl });
        } catch {
          continue;
        }
      }
      return NextResponse.json({ error: "Conflict confirming invitation" }, { status: 409 });
    }

    if (body.type === "reject_invitation" && body.invitationId) {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
      }
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, etag } = await loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY);
        const idx = data.findIndex((i) => i.id === body.invitationId);
        if (idx === -1) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
        const cur = data[idx]!;
        const updated: StoredInvitationOrder = {
          ...cur,
          paymentStatus: "REJECTED",
          snapshot: cur.snapshot ? { ...cur.snapshot, paymentStatus: "REJECTED" } : cur.snapshot,
        };
        const next = [...data];
        next[idx] = updated;
        try {
          await store.putWithCas(INVITATIONS_KEY, next, etag);
          return NextResponse.json({ ok: true, invitation: updated });
        } catch {
          continue;
        }
      }
      return NextResponse.json({ error: "Conflict rejecting invitation" }, { status: 409 });
    }

    if (body.type === "sync_invitation_guests" && body.slug && Array.isArray(body.guests)) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, etag } = await loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY);
        const idx = data.findIndex((i) => i.slug === body.slug);
        if (idx === -1) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
        const cur = data[idx]!;
        const updated: StoredInvitationOrder = {
          ...cur,
          guestCount: body.guests.length,
          acceptedCount: body.guests.filter((g) => g.rsvp === "ACCEPTED").length,
          pendingCount: body.guests.filter((g) => g.rsvp === "PENDING").length,
          snapshot: cur.snapshot ? { ...cur.snapshot, guests: body.guests } : cur.snapshot,
        };
        const next = [...data];
        next[idx] = updated;
        try {
          await store.putWithCas(INVITATIONS_KEY, next, etag);
          return NextResponse.json({ ok: true, invitation: updated });
        } catch {
          continue;
        }
      }
      return NextResponse.json({ error: "Conflict syncing guests" }, { status: 409 });
    }

    if (body.type === "guest_rsvp" && body.slug && body.guestToken && body.rsvp) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, etag } = await loadListWithETag<StoredInvitationOrder>(INVITATIONS_KEY);
        const idx = data.findIndex((i) => i.slug === body.slug);
        if (idx === -1) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
        const cur = data[idx]!;
        const guests = (cur.snapshot?.guests ?? []).map((g) =>
          g.token === body.guestToken ? { ...g, rsvp: body.rsvp! } : g,
        );
        const updated: StoredInvitationOrder = {
          ...cur,
          acceptedCount: guests.filter((g) => g.rsvp === "ACCEPTED").length,
          pendingCount: guests.filter((g) => g.rsvp === "PENDING").length,
          snapshot: cur.snapshot ? { ...cur.snapshot, guests } : cur.snapshot,
        };
        const next = [...data];
        next[idx] = updated;
        try {
          await store.putWithCas(INVITATIONS_KEY, next, etag);
          return NextResponse.json({ ok: true, invitation: updated });
        } catch {
          continue;
        }
      }
      return NextResponse.json({ error: "Conflict updating RSVP" }, { status: 409 });
    }

    return NextResponse.json({ error: "Invalid request type" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save order" },
      { status: 500 },
    );
  }
}
