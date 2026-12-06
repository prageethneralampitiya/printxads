"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "@/lib/cart";
import { useInvitePlatform } from "@/lib/invite-platform-store";
import {
  accountExists,
  loginAccount,
  logoutAccount,
  registerAccount,
  resetAccountPassword,
  useUserAuth,
} from "@/lib/user-auth";
import { sendResetOtp, sendVerificationOtp, verifyOtpCode } from "@/lib/email-client";

function AccountPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nextUrl = params.get("next") || "";

  const { user, hydrated } = useUserAuth();
  const { count: cartCount } = useCart();
  const { state: inviteState } = useInvitePlatform();

  const [mode, setMode] = useState<"register" | "login" | "forgot">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  async function handleSendOtp(purpose: "verify" | "reset") {
    setError("");
    setStatusMsg("");
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) {
      setError("Enter a valid email address first.");
      return;
    }
    if (purpose === "reset" && !accountExists(normalized)) {
      setError("No account found for that email address.");
      return;
    }
    setSendingOtp(true);
    try {
      const res =
        purpose === "verify"
          ? await sendVerificationOtp(normalized, name)
          : await sendResetOtp(normalized);
      if (!res.ok || !res.challengeToken) {
        setError(res.error || "Could not send code.");
        return;
      }
      if (!res.configured) {
        setError("Brevo email service (BREVO_API_KEY) is not configured yet in environment variables.");
        return;
      }
      if (!res.sentViaBrevo) {
        setError(res.error || "Brevo failed to send the email. Check BREVO_API_KEY and sender verification.");
        return;
      }
      setChallengeToken(res.challengeToken);
      setOtpSent(true);
      setStatusMsg(`6-digit code sent to ${normalized}. Check your inbox (and spam folder).`);
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatusMsg("");

    if (mode === "forgot") {
      if (!otpSent || !challengeToken) {
        await handleSendOtp("reset");
        return;
      }
      const check = await verifyOtpCode({
        email,
        code: otpCode,
        purpose: "reset",
        challengeToken,
      });
      if (!check.ok) {
        setError(check.error || "Invalid reset code.");
        return;
      }
      const resetRes = resetAccountPassword({ email, newPassword: password });
      if (!resetRes.ok) {
        setError(resetRes.error);
        return;
      }
      const loggedIn = loginAccount({ email, password });
      if (loggedIn.ok) {
        setStatusMsg("Password reset successful! You are now signed in.");
        if (nextUrl) setTimeout(() => router.push(nextUrl), 500);
      }
      return;
    }

    if (mode === "register") {
      // If Brevo verification code was sent, verify it before registering
      if (otpSent && challengeToken) {
        const check = await verifyOtpCode({
          email,
          code: otpCode,
          purpose: "verify",
          challengeToken,
        });
        if (!check.ok) {
          setError(check.error || "Invalid verification code.");
          return;
        }
      }
      const res = registerAccount({ name, email, password, phone, verified: Boolean(otpSent && challengeToken) });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const syncParts: string[] = [];
      if (res.syncedCart > 0) syncParts.push(`${res.syncedCart} cart item(s)`);
      if (res.syncedInvite) syncParts.push("your invitation draft");
      setStatusMsg(
        syncParts.length > 0
          ? `Account ready! Synced ${syncParts.join(" and ")} from your browser cache.`
          : "Account ready!",
      );
      if (nextUrl) setTimeout(() => router.push(nextUrl), 500);
      return;
    }

    const res = loginAccount({ email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }

    const syncParts: string[] = [];
    if (res.syncedCart > 0) syncParts.push(`${res.syncedCart} cart item(s)`);
    if (res.syncedInvite) syncParts.push("your invitation draft");
    setStatusMsg(
      syncParts.length > 0
        ? `Account ready! Synced ${syncParts.join(" and ")} from your browser cache.`
        : "Account ready!",
    );

    if (nextUrl) {
      setTimeout(() => router.push(nextUrl), 500);
    }
  }

  if (!hydrated) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#161618] text-white">
        <div className="container-x py-20 text-center text-sm text-white/60">
          Loading account…
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#161618] text-white">
        <div className="container-x py-14">
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="rounded-3xl border border-white/10 bg-[#1e1e24] p-8 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#a799ff]">
                  Synced Account
                </p>
                <h1 className="mt-1 font-display text-3xl font-bold text-white">
                  {user.name}
                </h1>
                <p className="mt-1 text-sm text-white/70">{user.email}</p>
                {user.phone && <p className="text-xs text-white/55">{user.phone}</p>}
              </div>
              <button
                type="button"
                onClick={() => logoutAccount()}
                className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white/80 hover:border-rose-400 hover:text-rose-300"
              >
                Sign Out
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#1e1e24] p-6 shadow-xl">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#a799ff]">
                Saved Invitation Project
              </p>
              <h2 className="mt-2 font-display text-xl font-bold text-white">
                {inviteState.data.brideName} &amp; {inviteState.data.groomName}
              </h2>
              <p className="mt-1 text-xs text-white/65">
                {inviteState.data.dateLabel} · {inviteState.data.hotelTitle}
              </p>
              <Link
                href="/invitations/studio"
                className="mt-4 inline-block rounded-full bg-[#5b46f6] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#4f3df5]"
              >
                Open Invitation Editor →
              </Link>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#1e1e24] p-6 shadow-xl">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#a799ff]">
                Synced Print Cart
              </p>
              <h2 className="mt-2 font-display text-xl font-bold text-white">
                {cartCount} {cartCount === 1 ? "Item" : "Items"} in Cart
              </h2>
              <p className="mt-1 text-xs text-white/65">
                Your cached print shop items are linked to your account.
              </p>
              <Link
                href="/print"
                className="mt-4 inline-block rounded-full border border-white/20 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:border-[#5b46f6]"
              >
                Browse Print Shop →
              </Link>
            </div>
          </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#161618] text-white">
      <div className="container-x py-14">
        <div className="mx-auto max-w-md">
          <div className="rounded-3xl border border-white/10 bg-[#1e1e24] p-8 shadow-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#a799ff]">
            Print X Account
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">
            {mode === "register" ? "Create Account" : "Welcome Back"}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-white/65">
            Create an account to customize &amp; save your e-invitations. Any templates or cart items already in your browser cache will automatically sync to your account.
          </p>

          {(cartCount > 0 || inviteState.data.brideName) && (
            <div className="mt-4 rounded-xl border border-[#5b46f6]/40 bg-[#5b46f6]/15 px-4 py-3 text-xs text-[#d6d0ff]">
              Ready to sync from cache:{" "}
              <strong>{inviteState.data.brideName} &amp; {inviteState.data.groomName}</strong> invitation
              {cartCount > 0 ? ` + ${cartCount} cart item(s)` : ""}.
            </div>
          )}

          <div className="mt-6 grid grid-cols-3 rounded-full border border-white/15 bg-black/30 p-1 text-[11px] font-semibold sm:text-xs">
            <button
              type="button"
              onClick={() => { setMode("register"); setOtpSent(false); setOtpCode(""); setError(""); setStatusMsg(""); }}
              className={`rounded-full py-2 transition ${mode === "register" ? "bg-[#5b46f6] text-white" : "text-white/65 hover:text-white"}`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => { setMode("login"); setOtpSent(false); setOtpCode(""); setError(""); setStatusMsg(""); }}
              className={`rounded-full py-2 transition ${mode === "login" ? "bg-[#5b46f6] text-white" : "text-white/65 hover:text-white"}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode("forgot"); setOtpSent(false); setOtpCode(""); setError(""); setStatusMsg(""); }}
              className={`rounded-full py-2 transition ${mode === "forgot" ? "bg-[#5b46f6] text-white" : "text-white/65 hover:text-white"}`}
            >
              Reset Password
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Kasun Perera"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#5b46f6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                    WhatsApp / Mobile (optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+94 77 XXX XXXX"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#5b46f6]"
                  />
                </div>
              </>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Email Address
                </label>
                {(mode === "register" || mode === "forgot") && (
                  <button
                    type="button"
                    disabled={sendingOtp}
                    onClick={() => void handleSendOtp(mode === "register" ? "verify" : "reset")}
                    className="text-[11px] font-semibold text-[#a799ff] hover:text-white disabled:opacity-50"
                  >
                    {sendingOtp
                      ? "Sending code..."
                      : otpSent
                        ? "Resend 6-digit code"
                        : "Send verification code →"}
                  </button>
                )}
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#5b46f6]"
              />
            </div>

            {((mode === "register" && otpSent) || (mode === "forgot" && otpSent)) && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#a799ff]">
                  6-Digit Email Code
                </label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit code from email"
                  className="mt-1.5 w-full rounded-xl border border-[#5b46f6]/50 bg-black/35 px-3.5 py-2.5 font-mono text-base tracking-[0.25em] text-white outline-none focus:border-[#5b46f6]"
                />
              </div>
            )}

            {(mode !== "forgot" || otpSent) && (
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                    {mode === "forgot" ? "New Password" : "Password"}
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => { setMode("forgot"); setOtpSent(false); setError(""); setStatusMsg(""); }}
                      className="text-[11px] text-[#a799ff] hover:text-white"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 4 characters"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#5b46f6]"
                />
              </div>
            )}

            {error && (
              <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}
            {statusMsg && (
              <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {statusMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={sendingOtp}
              className="w-full rounded-full bg-[#5b46f6] py-3 text-xs font-bold uppercase tracking-widest text-white shadow-lg transition hover:bg-[#4f3df5] disabled:opacity-50"
            >
              {mode === "register"
                ? otpSent
                  ? "Verify Code & Create Account →"
                  : "Create Account & Sync Cache →"
                : mode === "forgot"
                  ? otpSent
                    ? "Verify Code & Reset Password →"
                    : "Send Reset Code to Email →"
                  : "Sign In & Sync →"}
            </button>
          </form>
        </div>
      </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-4rem)] bg-[#161618] text-white">
          <div className="container-x py-20 text-center text-sm text-white/60">Loading…</div>
        </div>
      }
    >
      <AccountPageInner />
    </Suspense>
  );
}
