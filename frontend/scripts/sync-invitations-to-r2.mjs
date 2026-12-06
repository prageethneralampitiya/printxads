import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { S3Client, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";

// Load frontend/.env.local if present
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL } =
  process.env;

if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME || !R2_PUBLIC_URL) {
  console.error("Missing R2_* environment variables in .env.local");
  process.exit(1);
}

const client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const MIME = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

function hasFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/**
 * Option 2 Media Optimization Pipeline:
 * - MP4: re-encodes with H.264 CRF 26 + `-movflags +faststart` (instant streaming start)
 * - MP3 > 2 MB: re-encodes to 128kbps CBR to cut mobile load time
 */
function optimizeMediaIfPossible(filePath, ext, ffmpegAvailable) {
  if (!ffmpegAvailable) return { uploadPath: filePath, cleanup: null };
  const stat = fs.statSync(filePath);
  const tmpFile = path.join(os.tmpdir(), `px-opt-${Date.now()}-${path.basename(filePath)}`);

  try {
    if (ext === ".mp4") {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-i",
          filePath,
          "-c:v",
          "libx264",
          "-crf",
          "26",
          "-preset",
          "fast",
          "-movflags",
          "+faststart",
          "-vf",
          "scale='min(1280,iw)':-2",
          "-c:a",
          "aac",
          "-b:a",
          "128k",
          tmpFile,
        ],
        { stdio: "ignore" },
      );
      if (fs.existsSync(tmpFile) && fs.statSync(tmpFile).size > 0) {
        return { uploadPath: tmpFile, cleanup: () => fs.rmSync(tmpFile, { force: true }) };
      }
    } else if (ext === ".mp3" && stat.size > 2 * 1024 * 1024) {
      execFileSync(
        "ffmpeg",
        ["-y", "-i", filePath, "-codec:a", "libmp3lame", "-b:a", "128k", tmpFile],
        { stdio: "ignore" },
      );
      if (fs.existsSync(tmpFile) && fs.statSync(tmpFile).size < stat.size) {
        return { uploadPath: tmpFile, cleanup: () => fs.rmSync(tmpFile, { force: true }) };
      }
    }
  } catch {
    if (fs.existsSync(tmpFile)) fs.rmSync(tmpFile, { force: true });
  }

  return { uploadPath: filePath, cleanup: null };
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile() && !entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

const publicDir = path.resolve(process.cwd(), "public");
const targets = [
  path.join(publicDir, "invitations-media"),
  path.join(publicDir, "images", "invitations"),
];

const files = targets.flatMap(walkFiles);
if (files.length === 0) {
  console.log("No invitation media files found to sync.");
  process.exit(0);
}

const ffmpegAvailable = hasFfmpeg();
if (!ffmpegAvailable) {
  console.log("ℹ ffmpeg not found on PATH — uploading original files (install ffmpeg for +faststart & compression).");
}

let uploaded = 0;
let skipped = 0;

for (const filePath of files) {
  const relKey = path.relative(publicDir, filePath).replace(/\\/g, "/");
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || "application/octet-stream";

  const { uploadPath, cleanup } = optimizeMediaIfPossible(filePath, ext, ffmpegAvailable);
  try {
    const stat = fs.statSync(uploadPath);

    try {
      const head = await client.send(
        new HeadObjectCommand({ Bucket: R2_BUCKET_NAME, Key: relKey }),
      );
      if (head.ContentLength === stat.size) {
        skipped++;
        console.log(`✓ Skip (already in R2): ${relKey}`);
        continue;
      }
    } catch {
      // not in R2 yet
    }

    const body = fs.readFileSync(uploadPath);
    await client.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: relKey,
        Body: body,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    uploaded++;
    console.log(`↑ Uploaded (${(stat.size / 1024 / 1024).toFixed(2)} MB): ${R2_PUBLIC_URL.replace(/\/+$/, "")}/${relKey}`);
  } finally {
    if (cleanup) cleanup();
  }
}

console.log(`Done! Uploaded: ${uploaded}, Skipped: ${skipped}`);
