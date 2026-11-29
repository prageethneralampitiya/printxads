import type { Metadata } from "next";
import { DEFAULT_NILAME_DATA, NilameInvitation } from "@/components/NilameInvitation";

export const metadata: Metadata = { title: "Ivory Nilame · Sample Wedding Invitation" };

export default function DemoInvitationPage() {
  return <NilameInvitation data={DEFAULT_NILAME_DATA} />;
}
