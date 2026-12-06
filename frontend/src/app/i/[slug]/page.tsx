import Link from "next/link";
import { notFound } from "next/navigation";
import { loadInvitationBySlug } from "@/lib/orders-r2";
import { PublicInviteClient } from "./PublicInviteClient";

export const dynamic = "force-dynamic";

export default async function PublicInvitationSlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ g?: string }>;
}) {
  const { slug } = await params;
  const { g } = await searchParams;

  const inv = await loadInvitationBySlug(slug);
  if (!inv || !inv.snapshot) {
    notFound();
  }

  if (inv.paymentStatus !== "CONFIRMED") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 text-center text-white">
        <div className="max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Pending Confirmation
          </p>
          <h1 className="font-display text-2xl font-bold">{inv.coupleTitle}</h1>
          <p className="text-sm text-zinc-400">
            This invitation (Ref: <span className="font-mono">{inv.id}</span>) is awaiting payment
            verification by PRINT X ADS.LK. Once confirmed, it will be live here!
          </p>
          <Link
            href="/invitations/studio"
            className="inline-block rounded-lg bg-white px-4 py-2 text-xs font-bold text-zinc-900"
          >
            Back to Invitation Studio
          </Link>
        </div>
      </div>
    );
  }

  const guest = g ? inv.snapshot.guests.find((x) => x.token === g) ?? null : null;

  return <PublicInviteClient slug={slug} snapshot={inv.snapshot} guest={guest} />;
}
