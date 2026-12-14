# Changelog

## 2026-12-14 — Repair repository guidance, release gates, and Cloudflare build contract (0.2.9)
- Restored repository-wide engineering instructions at root AGENTS.md and removed the misleading docs/AGENTS.md placeholder.
- Rewrote docs/SYSTEM_MAP.md as the current Lanes architecture map; corrected NoteLab repository naming, shared identity boundaries, local-first/cloud-sync status, Worker identity, and source-to-mirror release topology.
- Corrected README and docs/LANES-V2.md deployment, test, Worker, and project-persistence instructions; aligned docs/CLOUD_PROJECT_SYNC.md with the current NoteLab repository name.
- Added the missing npm test command and its test-only dependencies; CI now runs the existing TypeScript and script regression suites before type checking and builds.
- Added an explicit Cloudflare build/deploy script pair; CI now verifies the cloudflare_module build output for Worker lanes.
- Changed mirror synchronization to workflow_run gating: it waits for LANES CI and Release specification gate to pass for the exact source SHA before attempting a fast-forward-only mirror push.
- Existing floating transport, sticky track controls, and 44px hit targets were preserved; no audio/DSP source was changed.
- First CI test run executed 283 tests: 271 passed and 12 exposed test-harness issues (repo site.json leaking into PWA unit fixtures, missing App Builder marker guidance after the AGENTS relocation, and PipeWire runtime libraries absent on the runner). These are being corrected before the release gates are accepted.
- The test harness now isolates PWA fixtures from the live repository site identity, retains the App Builder marker/prohibition contract in root AGENTS.md, and installs the PipeWire libraries required by the offline Web Audio test runtime. CI is rerunning these corrections.
- Mirror sync now checks both exact-SHA mandatory workflow conclusions before validating the PAT, so an early credential failure cannot short-circuit the required gate wait. Mirror sync still requires CLASSIC4440_LANES_SYNC_PAT in Classic4440/lanes Actions secrets. Cloudflare Workers Builds still requires a valid build token; live deployment is not claimed.

## 2026-12-14 — Verify workspace ergonomics and mirror CI wiring (0.2.8)
- Verified the mobile floating transport pill, safe-area positioning, and 44px Play/Stop/BPM/seek controls remain intact.
- Verified the desktop transport remains in its frosted sticky header and the track-control sidebar remains pinned to the left while the arrangement scrolls.
- Verified track selection, mute, solo, delete, volume, pan, and instrument controls retain 44px minimum interactive targets.
- Audited `.github/workflows/sync-classicbrandco.yml`: it targets `https://github.com/classicbrandco/lanes.git` and references `${{ secrets.CLASSIC4440_LANES_SYNC_PAT }}` exactly. No workflow or audio-engine changes were needed.
- GitHub Actions: LANES CI (type check, lint, production build) and release-spec validation passed on the preceding CI commit. Mirror sync did not proceed because the runner received an empty `CLASSIC4440_LANES_SYNC_PAT`; the secret must be available in the `Classic4440/lanes` repository Actions context before mirror synchronization can pass.

## 2026-12-14 — Standardize LANES mirror sync secret (0.2.8)
- Use the exact uppercase repository secret `CLASSIC4440_LANES_SYNC_PAT` in the ClassicBrandCo sync workflow and its validation message.
- Retain the existing source-of-truth guard, concurrency protection, and fast-forward-only mirror push; existing CI and release workflows remain unchanged.


## 2026-12-13 — Finish project action hit-area pass (0.2.7)
- Brought the multiline Save as action into the same 44px minimum touch-target baseline as the other project actions.

## 2026-12-13 — Complete 44px workspace hit areas (0.2.6)
- Expanded the master-volume slider thumb's transparent pointer hit area without enlarging its visible knob.
- Applied 44px minimum hit areas to project actions, save/export menu items, analysis controls and MIDI transpose controls.
- Preserved compact visual icons while increasing their usable touch regions.

## 2026-12-13 — Stabilize track sidebar selection state (0.2.5)
- Derive the active track from the current project instead of synchronously repairing React state in an effect; this avoids cascading renders when tracks are deleted or projects change.
- Remove the obsolete fixed sidebar-width constant after moving to responsive width classes.

## 2026-12-13 — Apple HIG workspace ergonomics (0.2.4)
- Reworked the left track-control column into a collapsible desktop sidebar with compact track selection, persistent horizontal pinning and active-track feedback.
- Expanded mute, solo, delete, volume, pan, instrument and brightness hit regions to the 44px web target baseline.
- Refined the desktop transport into a stable frosted top-header surface and enlarged transport, BPM, seek, tempo adjustment and key controls.
- Increased the mobile floating transport pill hit areas to 44px, retained safe-area spacing, and kept the arrangement vertically scrollable behind it with bottom clearance.
- Preserved the existing IndexedDB project model, Web Audio engine, clip-editing behavior, analysis pipeline and tempo detection logic.
- Added a fast-forward-only ClassicBrandCo mirror workflow using the `CLASSIC4440_LANES_SYNC_PAT` secret; existing CI and release-spec workflows remain unchanged.
- TypeScript, lint, production build and release-spec verification are required before this release is considered complete; physical-device QA remains separate.

## 2026-12-13 — Restore idle-screen overflow fix (0.2.3)
- Preserve the project-open viewport constraint while retaining the latest PWA manifest typing correction and the scrollable empty-project landing screen.

## 2026-12-13 — Correct PWA manifest type contract (0.2.2)
- Aligned the shared PWA manifest helper declaration with its existing JavaScript implementation, including the optional site identity argument. This removes a repository-wide TypeScript check failure without changing runtime behavior.

## 2026-12-13 — Preserve idle-screen scrolling (0.2.1)
- Keep the empty-project landing screen naturally scrollable; apply the fixed-height, clipped viewport only after a project is open.

## 2026-12-13 — Apple-style DAW workspace ergonomics (0.2.0)
- Bound the studio to the viewport so the arrangement scrolls independently of the project and transport controls.
- Added a safe-area-aware floating mobile transport pill with always-accessible Play, Stop, BPM, position and seek controls.
- Kept the full transport and spectrum in the desktop header; the transport remains visible while the arrangement scrolls.
- Pinned the track-header column to the left edge and applied translucent, blurred surfaces to transport, project bar, track headers and analysis side panel.
- Preserved the DAW engine, clip editing, project persistence and tempo/key editing paths. No metronome engine or metronome control existed in the inspected code, so no non-functional toggle was introduced.
- Verification is pending the GitHub Actions run for this commit; mobile-device interaction has not been manually exercised in this environment.

## 2026-12-03 — Home screen name and icon
- Installed app name comes from `src/lib/og/site.json` (`LANES`). `lanes.uwon.workers.dev` is not a `*.grok.me` host, so the manifest used to fall back to "Grok App".
- Home-screen icon is the lane mark (`public/favicon.svg` rendered to `public/lanes-icon-180.png`), not the platform icon.

## 2026-11-30 — Shared library and cloud project snapshots
- Email/password sign-in on the shared Supabase project `adglpnjjavgohrriieme`, the same account as NoteLab2 and CAM Studio. Better Auth/Grok stays the platform gate. CAM OS is not on this project.
- A signed-in project mirrors its manifest to `public.lanes_projects` (stable local id, optimistic `revision`). IndexedDB remains the local source of truth.
- Private bucket `creative-shared-assets` and table `public.creative_shared_assets` (150 MB per object, owner folder only). Audio is uploaded only from **Upload media**, and restored with **Download from cloud**.
- Project bar: **Sync cloud**, plus a shared-library browser that imports audio and MIDI into the DAW.
- The browser uses the publishable or anon key only. The service-role key is not a Vite variable. Admin access for LANES cloud rows is documented in `docs/CLOUD_PROJECT_SYNC.md`.
- Sign-in and cross-device sync still need a live check on `https://lanes.uwon.workers.dev`.

## 2026-11-25 — Handshake verified live + worker name
- End-to-end NoteLab → Lanes MIDI handshake is **verified live** (mobile): `NOTELAB_HELLO` / `LANES_READY` / compressed `NOTELAB_DATA` loaded Melody, Chords, Bass, and Drums.
- Cloudflare Worker name in `vite.config.ts` changed from `cam-audio-anylizer` to **`lanes`** so CI matches the deployed worker (`lanes.uwon.workers.dev`).
- Documented required handshake env vars in `docs/SYSTEM_MAP.md`.

## 2026-11-25 — shadcn missing dep
- Added **`class-variance-authority@^0.7.1`** (used by `src/components/ui/button.tsx` and `badge.tsx`).
- Verified already present: `clsx`, `tailwind-merge`, `@radix-ui/*`, `lucide-react`, `sonner`, `cmdk`, `vaul`.

## 2026-11-25 — TanStack Start + Vite 8 + Nitro (build unblock)
- **Added** `@tanstack/react-start@^1.169.7`.
- Bumped `@tanstack/react-router` → `^1.170.46`.
- **Vite** → **`^8.3.8`**. **`@vitejs/plugin-react`** → `^6.3.0`.
- **nitro** → **`3.0.261103-rc`** (`nitro@3.0.1` does not exist on npm).
- **No `package-lock.json`** — Cloudflare runs a fresh `npm install`.

## 2026-11-25 — Full dependency audit (stable install)
- Pinned every `@radix-ui/*` package to a published npm version.
- Kept `lz-string@^1.5.0` for the NoteLab postMessage handshake.
