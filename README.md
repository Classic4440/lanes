# Lanes

**Local-first audio studio + deep analysis**  
(formerly `cam-audio-anylizer`)

Part of the **CAM ecosystem** (4 repos).

- **Live / deploy:** Cloudflare Workers (`lanes.uwon.workers.dev`; Worker name `lanes`)
- **Repo:** https://github.com/Classic4440/lanes

---

## Role in the ecosystem

| Repo | Role |
|------|------|
| [NoteLab2](https://github.com/Classic4440/NoteLab2) | Creation + learning workspace (FL Studio focused) |
| **lanes** (this) | Deep analysis, stems, MIDI, multi-track arrangement |
| [camleinad](https://github.com/Classic4440/camleinad) | Public artist website |
| [camOS](https://github.com/Classic4440/camOS) | Private owner desk |

**Developer entry point for the whole system:**  
→ [camOS README](https://github.com/Classic4440/camOS/blob/main/README.md)

Canonical architecture map:  
→ https://github.com/Classic4440/NoteLab2/blob/main/docs/SYSTEM_MAP.md

Local mirror → **[docs/SYSTEM_MAP.md](docs/SYSTEM_MAP.md)**

---

## Studio + AudioMass editor

Top bar switches between:

- **Studio** — analysis + arrangement timeline
- **Editor** — [AudioMass](https://github.com/pkalogiros/audiomass) (MIT) embedded from `public/audiomass/`

Flows:

- Studio → Editor: **Edit mix** bounces the mix and opens it in the editor
- Editor → Studio: **Analyse in Studio** (new project) or **Add as track** (open project)

Code: `src/components/editor/`, `src/components/app-nav.tsx`, `src/lib/editor/`.  
See `public/audiomass/LANES-NOTES.md` for changes to the vendored copy.

Deeper design and capability notes → **[docs/LANES-V2.md](docs/LANES-V2.md)** and **[docs/TEMPO-NOTES.md](docs/TEMPO-NOTES.md)**

---

## Key capabilities (v2)

- Projects saved in browser IndexedDB (original audio + analysis + waveform cache)
- Timeline with clips, mute/solo, volume/pan, snap, undo/redo
- High-accuracy analysis (tempo, key, chords, downbeats, drums, bass, sections) in a Web Worker
- Model-free stem separation (drums / bass / vocals / other)
- Convert detections → editable MIDI tracks
- Export: mix WAV, per-track WAVs, selected clips, `.mid`, project file

---

## Deploy (Cloudflare Workers)

The Vite/Nitro configuration selects the Cloudflare Workers preset when `WORKERS_CI=1` or `CF_PAGES=1`. A plain `npm run build` defaults to the Vercel preset.

```bash
npm install --no-package-lock --no-audit --no-fund
WORKERS_CI=1 npm run build
npx wrangler deploy --config .output/server/wrangler.json
```

In Cloudflare Workers Builds, set `WORKERS_CI=1` as a build environment variable and use `npm run build` as the build command. Do not use the obsolete `deploy:cf` or `build:cf` script names; they are not defined in `package.json`.

---

## Testing

```bash
npm test
npm run check
npm run lint
node --experimental-strip-types scripts/analyze-file.ts song.mp3
```

The CI workflow runs type checking, lint, the Node.js test suite, and a Cloudflare Workers production build.

---

## Changelog (2026-11-24)

- Pointed developers to camOS README as the main ecosystem entry point
- Corrected SYSTEM_MAP to the real 4-repo set
- Explicitly marked `camleinad-public` as archived / wrong target


## Shared creative-app account

LANES now exposes a Supabase email/password account control in the top navigation. It uses the same Supabase Auth project as NoteLab2 and CAM Studio:

- Supabase project: `adglpnjjavgohrriieme`
- Production origin: `https://lanes.uwon.workers.dev`
- Required public build variables: `VITE_SUPABASE_URL` and either `VITE_SUPABASE_PUBLISHABLE_KEY` (recommended) or `VITE_SUPABASE_ANON_KEY`
- Signup confirmation and password recovery return to the current LANES origin.

Use the same email/password credentials in LANES, NoteLab2 and CAM Studio. These are shared user identities, not a cross-domain browser session: each domain maintains its own session and may require its own sign-in. CAM OS remains a separate identity boundary.

The legacy Better Auth/Grok gate integration remains in the codebase for platform gate and connector flows. It is not the account identity used by the shared `lanes_projects` Supabase table. Project data ownership must use the verified Supabase Auth user ID, never a Better Auth/Grok ID or a client-supplied owner ID.

The DAW syncs project structure and MIDI snapshots to the private `lanes_projects` table after an idle debounce, with an explicit **Sync cloud** action and optimistic revision checks. Original audio is uploaded separately through **Upload media** to the private shared `creative-shared-assets` bucket; opening a cloud project on another device exposes **Download media** to restore missing audio. Waveform caches remain local. Each file is limited to 150 MiB, and transfer actions confirm estimated data usage before starting. The shared Supabase project must allow `https://lanes.uwon.workers.dev/**` in Auth → URL Configuration; keep `https://camos.uwon.workers.dev/**` excluded.


## Shared private file library

The shared Supabase project now contains a private `creative-shared-assets` bucket and owner-scoped `creative_shared_assets` metadata table for LANES, NoteLab2 and CAM Studio. Objects use the path format `{user_id}/{asset_id}/{filename}`, with a 150 MiB limit and authenticated-owner RLS. The bucket is not public. LANES now uploads and restores project audio through the shared bucket and records each asset in `creative_shared_assets`. NoteLab2 and CAM Studio still need their own library browsing/import controls before cross-app file transfer is complete.
