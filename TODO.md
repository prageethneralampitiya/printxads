# Future Tasks — PRINT X ADS.LK

## 1. Connect Cloudflare R2 Custom Domain (`media.printxads.lk`) — Option 3
Goal: Replace the `pub-*.r2.dev` development URL with a custom Cloudflare domain so R2 media is served through Cloudflare's regional CDN edge cache + HTTP/3 (faster loading across Sri Lanka).

### Steps
1. Ensure `printxads.lk` DNS is managed on Cloudflare.
2. Open **Cloudflare Dashboard → R2 → `printxads` bucket → Settings → Custom Domains**.
3. Click **Connect Domain** and enter `media.printxads.lk` (Cloudflare automatically adds the DNS record & SSL).
4. Update environment variables in **Vercel → Project Settings → Environment Variables** and `frontend/.env.local`:
   - `R2_PUBLIC_URL=https://media.printxads.lk`
   - `NEXT_PUBLIC_R2_PUBLIC_URL=https://media.printxads.lk`
5. Add `https://media.printxads.lk` to `next.config.ts` `images.remotePatterns` and verify `middleware.ts` `R2_PUBLIC_URL` CSP allows it.
6. Redeploy on Vercel.

## 2. Optional: Install `ffmpeg` for Automatic Video/Audio Compression
- Install `ffmpeg` (or `npm i -D ffmpeg-static` in `frontend/`) before running `npm run sync:r2` so new `.mp4` and `.mp3` invitation templates are automatically compressed with `+faststart` metadata before uploading to R2.

## 3. E-Invitations Studio & Payment Improvements
- [ ] **Align Template Pricing:** Match `getTemplateFeeMinor()` in `frontend/src/lib/invite-platform-store.ts` with per-template `priceMinor` values in `frontend/src/data/invitation-templates.ts` so `/invitations` and `/invitations/studio` show the exact same fee.
- [ ] **Sync Post-Payment Design Edits to R2:** Add a `Save Live Updates` sync action in `frontend/src/app/invitations/studio/page.tsx` so couple names, date, venue, story, and gallery edits made *after* payment update the live `/i/[slug]` page in Cloudflare R2 (`config/invitation-orders.json`).
- [ ] **Pull Live Guest RSVPs into Studio:** Add a `Refresh Live RSVPs` sync in the Studio **RSVP & Tables** tab so guest `Confirm Attendance / Decline` responses submitted on `/i/[slug]?g=<token>` appear inside the host's Studio view.
- [ ] **Cross-Device Invitation Recovery:** Add a "Load My Paid Invitation (by Booking Ref / Slug)" lookup in `/invitations/studio` so customers can manage their guest list from any phone or computer (not just the original browser's `localStorage`).
- [ ] **Gate Card Sandbox Before Live Launch:** Guard `CARD_SANDBOX` (`SUCCESS`) behind an environment variable (e.g. `ALLOW_CARD_SANDBOX=false` in production) and integrate **PayHere** live payment gateway + server-side webhook verification.
- [ ] **Studio Code Cleanup:** Remove unused leftovers (`buildPublishWhatsAppUrl`, `setNewGuestTable`) and split `frontend/src/app/invitations/studio/page.tsx` into modular sub-components.

