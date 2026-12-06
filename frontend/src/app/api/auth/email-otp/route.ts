import { NextResponse } from "next/server";
import {
  buildPasswordResetEmail,
  buildVerificationEmail,
  createOtpChallenge,
  isBrevoConfigured,
  sendBrevoEmail,
  verifyOtpChallenge,
} from "@/lib/brevo";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: "send_verification" | "send_reset" | "verify";
      email?: string;
      name?: string;
      code?: string;
      purpose?: "verify" | "reset";
      challengeToken?: string;
    };

    const email = body.email?.trim().toLowerCase() || "";
    if (!email || !email.includes("@")) {
      return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 400 });
    }

    if (body.action === "send_verification") {
      const { code, challengeToken } = createOtpChallenge(email, "verify");
      const tpl = buildVerificationEmail(body.name || email.split("@")[0] || "", code);
      const sent = await sendBrevoEmail({
        toEmail: email,
        toName: body.name,
        subject: tpl.subject,
        htmlContent: tpl.html,
      });

      return NextResponse.json({
        ok: true,
        challengeToken,
        sentViaBrevo: sent.ok,
        configured: isBrevoConfigured(),
        error: sent.ok ? undefined : sent.error,
      });
    }

    if (body.action === "send_reset") {
      const { code, challengeToken } = createOtpChallenge(email, "reset");
      const tpl = buildPasswordResetEmail(email, code);
      const sent = await sendBrevoEmail({
        toEmail: email,
        subject: tpl.subject,
        htmlContent: tpl.html,
      });

      return NextResponse.json({
        ok: true,
        challengeToken,
        sentViaBrevo: sent.ok,
        configured: isBrevoConfigured(),
        error: sent.ok ? undefined : sent.error,
      });
    }

    if (body.action === "verify") {
      if (!body.code || !body.challengeToken || !body.purpose) {
        return NextResponse.json({ ok: false, error: "Missing verification code or token." }, { status: 400 });
      }
      const check = verifyOtpChallenge({
        email,
        code: body.code,
        purpose: body.purpose,
        challengeToken: body.challengeToken,
      });
      if (!check.valid) {
        return NextResponse.json({ ok: false, error: check.error || "Invalid code." }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "OTP request failed." },
      { status: 500 },
    );
  }
}
