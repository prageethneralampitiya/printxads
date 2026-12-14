"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { InvitationCategory } from "@/data/invitation-templates";
import type { CustomVideoTemplate } from "@/lib/custom-video-templates";
import { formatLkr } from "@/lib/format";
import { uploadMediaFile } from "@/lib/storage-client";
import { ToastBanner } from "../AdminUi";

const CATEGORIES: InvitationCategory[] = [
  "Kandyan & Poruwa",
  "Church & Christian",
  "Hindu & Tamil",
  "Muslim (Nikah & Walima)",
  "Homecoming",
  "Parties & Birthdays",
  "Signature",
];

export default function AdminInvitationVideosPage() {
  const [templates, setTemplates] = useState<CustomVideoTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<"" | "video" | "audio" | "poster">("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [category, setCategory] = useState<InvitationCategory>("Kandyan & Poruwa");
  const [priceLkr, setPriceLkr] = useState("15000");
  const [videoUrl, setVideoUrl] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [stopAtSec, setStopAtSec] = useState("5.5");
  const [playbackRate, setPlaybackRate] = useState("0.55");
  const [hasKissScene, setHasKissScene] = useState(false);
  const [noKissStopAtSec, setNoKissStopAtSec] = useState("1.5");
  const [isLight, setIsLight] = useState(true);
  const [accentHex, setAccentHex] = useState("#b8924a");

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/invitations/templates", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load video templates.");
      const data = (await res.json()) as { templates?: CustomVideoTemplate[] };
      setTemplates(data.templates ?? []);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load templates.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setTagline("");
    setCategory("Kandyan & Poruwa");
    setPriceLkr("15000");
    setVideoUrl("");
    setAudioUrl("");
    setPosterUrl("");
    setStopAtSec("5.5");
    setPlaybackRate("0.55");
    setHasKissScene(false);
    setNoKissStopAtSec("1.5");
    setIsLight(true);
    setAccentHex("#b8924a");
  }

  function startEdit(t: CustomVideoTemplate) {
    setEditingId(t.id);
    setName(t.name);
    setTagline(t.tagline);
    setCategory(t.category);
    setPriceLkr(String(Math.round(t.priceMinor / 100)));
    setVideoUrl(t.videoUrl);
    setAudioUrl(t.audioUrl ?? "");
    setPosterUrl(t.posterUrl ?? "");
    setStopAtSec(String(t.stopAtSec));
    setPlaybackRate(String(t.playbackRate));
    setHasKissScene(Boolean(t.hasKissScene));
    setNoKissStopAtSec(String(t.noKissStopAtSec ?? 1.5));
    setIsLight(t.isLight);
    setAccentHex(t.accentHex || "#b8924a");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleFileUpload(
    file: File | undefined,
    kind: "video" | "audio" | "poster",
  ) {
    if (!file) return;
    setUploadingField(kind);
    try {
      const res = await uploadMediaFile(file, "invitations-media");
      if (kind === "video") setVideoUrl(res.url);
      else if (kind === "audio") setAudioUrl(res.url);
      else setPosterUrl(res.url);
      setToast({
        msg: `${kind === "video" ? "Video" : kind === "audio" ? "Audio" : "Cover thumbnail"} uploaded to Cloudflare R2!`,
        type: "success",
      });
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Upload failed.",
        type: "error",
      });
    } finally {
      setUploadingField("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !videoUrl.trim()) {
      setToast({ msg: "Template name and uploaded 9:16 video are required.", type: "error" });
      return;
    }

    const slugBase = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const id = editingId || `vid-${slugBase || "tpl"}-${Date.now().toString(36).slice(-4)}`;

    const payload: CustomVideoTemplate = {
      id,
      name: name.trim(),
      tagline:
        tagline.trim() ||
        "Slow-motion 9:16 cinema wedding invitation video with live editable couple details.",
      category,
      priceMinor: Math.max(0, Math.round(Number(priceLkr || 0) * 100)),
      videoUrl: videoUrl.trim(),
      audioUrl: audioUrl.trim() || undefined,
      posterUrl: posterUrl.trim() || undefined,
      stopAtSec: Math.max(0.5, Number(stopAtSec) || 5.5),
      playbackRate: Math.min(1.5, Math.max(0.25, Number(playbackRate) || 0.55)),
      hasKissScene,
      noKissStopAtSec: hasKissScene ? Math.max(0.5, Number(noKissStopAtSec) || 1.5) : undefined,
      isLight,
      accentHex: accentHex || "#b8924a",
      createdAt: new Date().toISOString(),
    };

    setSaving(true);
    try {
      const res = await fetch("/api/invitations/templates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save", template: payload }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        templates?: CustomVideoTemplate[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to publish video template.");
      }
      if (data.templates) setTemplates(data.templates);
      setToast({
        msg: editingId
          ? `Updated video template "${payload.name}"!`
          : `Published "${payload.name}" live to /invitations & Studio!`,
        type: "success",
      });
      resetForm();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to save template.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(t: CustomVideoTemplate) {
    try {
      const res = await fetch("/api/invitations/templates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id: t.id }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        templates?: CustomVideoTemplate[];
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || "Delete failed.");
      if (data.templates) setTemplates(data.templates);
      setToast({ msg: `Removed "${t.name}".`, type: "success" });
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to delete template.",
        type: "error",
      });
    }
  }

  return (
    <div className="max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Invitation Video Templates
          </h1>
          <p className="text-sm text-slate-500">
            Upload your 9:16 Flow (Veo) `.mp4` videos and `.mp3` background songs directly to
            Cloudflare R2. Published templates appear automatically on{" "}
            <Link href="/invitations" target="_blank" className="text-sky-700 underline">
              /invitations
            </Link>{" "}
            and{" "}
            <Link href="/invitations/studio" target="_blank" className="text-sky-700 underline">
              /invitations/studio
            </Link>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Refresh List
        </button>
      </div>

      <ToastBanner
        message={toast.msg}
        type={toast.type}
        onDismiss={() => setToast({ msg: "", type: "success" })}
      />

      {/* Upload / Edit Form + Live 9:16 Video Preview */}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_320px]">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingId ? "Edit Video Template" : "Upload New Video Template"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-slate-500 hover:underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Template Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Kandyan Poruwa & Pahana"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InvitationCategory)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Short Description / Tagline
              </label>
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Slow-motion 9:16 cinema arrival with golden lamp lighting & music"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Media Uploads */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-800">
                1. Vertical 9:16 Video (.mp4 / .webm, max 25 MB) *
              </label>
              <input
                type="file"
                accept="video/mp4,video/webm"
                onChange={(e) => void handleFileUpload(e.target.files?.[0], "video")}
                className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
              {uploadingField === "video" && (
                <p className="mt-1 text-sky-700">Uploading video to Cloudflare R2...</p>
              )}
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Uploaded R2 video URL appears here (or paste .mp4 URL)"
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-800">
                  2. Background Song (.mp3 — optional)
                </label>
                <input
                  type="file"
                  accept="audio/mpeg"
                  onChange={(e) => void handleFileUpload(e.target.files?.[0], "audio")}
                  className="block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-slate-700 file:px-2.5 py-1 file:text-xs file:font-semibold file:text-white"
                />
                {uploadingField === "audio" && (
                  <p className="mt-1 text-sky-700">Uploading audio...</p>
                )}
                {audioUrl && <p className="mt-1 truncate text-emerald-700">✓ Audio attached</p>}
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-800">
                  3. Cover Poster Image (optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFileUpload(e.target.files?.[0], "poster")}
                  className="block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-slate-700 file:px-2.5 py-1 file:text-xs file:font-semibold file:text-white"
                />
                {uploadingField === "poster" && (
                  <p className="mt-1 text-sky-700">Uploading cover...</p>
                )}
                {posterUrl && <p className="mt-1 truncate text-emerald-700">✓ Cover attached</p>}
              </div>
            </div>
          </div>

          {/* Timing & Styling */}
          <div className="grid gap-3 sm:grid-cols-4 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Price (LKR)</label>
              <input
                type="number"
                min="0"
                value={priceLkr}
                onChange={(e) => setPriceLkr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Stop &amp; Reveal (sec)</label>
              <input
                type="number"
                step="0.05"
                min="0.5"
                value={stopAtSec}
                onChange={(e) => setStopAtSec(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Slow-Mo Speed</label>
              <input
                type="number"
                step="0.05"
                min="0.25"
                max="1.5"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Accent Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={accentHex}
                  onChange={(e) => setAccentHex(e.target.value)}
                  className="h-8 w-10 rounded border border-slate-200"
                />
                <select
                  value={isLight ? "light" : "dark"}
                  onChange={(e) => setIsLight(e.target.value === "light")}
                  className="flex-1 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                >
                  <option value="light">Light Theme</option>
                  <option value="dark">Dark Theme</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-slate-800">
              <input
                type="checkbox"
                checked={hasKissScene}
                onChange={(e) => setHasKissScene(e.target.checked)}
              />
              Video contains optional kiss scene (hidden by default)
            </label>
            {hasKissScene && (
              <label className="inline-flex items-center gap-2 text-slate-700">
                <span>No-Kiss Stop (sec):</span>
                <input
                  type="number"
                  step="0.05"
                  min="0.5"
                  value={noKissStopAtSec}
                  onChange={(e) => setNoKissStopAtSec(e.target.value)}
                  className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                />
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || Boolean(uploadingField)}
            className="w-full rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving
              ? "Publishing to R2..."
              : editingId
                ? "Save Video Template Changes"
                : "Publish Video Template Live"}
          </button>
        </form>

        {/* Live 9:16 Phone Preview */}
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            9:16 Video Preview
          </p>
          <div className="relative aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-[2rem] border-4 border-slate-900 bg-slate-950">
            {videoUrl ? (
              <video
                ref={previewVideoRef}
                src={videoUrl}
                poster={posterUrl || undefined}
                controls
                muted
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-400">
                <p className="font-semibold text-slate-200">No Video Selected</p>
                <p className="mt-1">Upload a 9:16 `.mp4` from Flow to preview and pick the stop frame.</p>
              </div>
            )}
          </div>
          {videoUrl && (
            <button
              type="button"
              onClick={() => {
                const cur = previewVideoRef.current?.currentTime;
                if (typeof cur === "number" && cur > 0.2) {
                  setStopAtSec(cur.toFixed(2));
                }
              }}
              className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Set &ldquo;Stop &amp; Reveal&rdquo; to Current Frame
            </button>
          )}
        </div>
      </div>

      {/* Published Templates List */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Uploaded Video Templates ({templates.length})
        </h2>
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading uploaded video templates...
          </div>
        ) : templates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            No custom video templates uploaded yet. Upload your first 9:16 `.mp4` above!
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => (
              <div
                key={t.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="relative aspect-[16/10] bg-slate-950">
                  <video
                    src={t.videoUrl}
                    poster={t.posterUrl || undefined}
                    muted
                    playsInline
                    controls
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-2 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-bold text-slate-900">{t.name}</p>
                      <p className="text-slate-500">
                        {t.category} · {formatLkr(t.priceMinor)}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Live
                    </span>
                  </div>
                  <p className="line-clamp-2 text-slate-600">{t.tagline}</p>
                  <p className="text-[11px] text-slate-400">
                    Stop: {t.stopAtSec}s · Speed: {t.playbackRate}x
                    {t.hasKissScene ? ` · No-Kiss Stop: ${t.noKissStopAtSec ?? 1.5}s` : ""}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startEdit(t)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(t)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
