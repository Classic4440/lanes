# Lanes

**Local-first audio studio + deep analysis**  
(formerly `cam-audio-anylizer`)

Part of the **CAM ecosystem** (5 active applications).

- **Live / deploy:** Cloudflare Workers (`lanes.uwon.workers.dev`; Worker name `lanes`)
- **Repo:** https://github.com/Classic4440/lanes

---

## Repository ownership and role

| Application | Canonical source | Downstream CI mirror | Production target / role |
|---|---|---|---|
| NoteLab | [ClassicBrandCo/NoteLab](https://github.com/ClassicBrandCo/NoteLab) | [Classic4440/NoteLab](https://github.com/Classic4440/NoteLab) | [notelab.uwon.workers.dev](https://notelab.uwon.workers.dev) — creation and learning workspace |
| **LANES** | [Classic4440/lanes](https://github.com/Classic4440/lanes) | [ClassicBrandCo/Lanes](https://github.com/ClassicBrandCo/Lanes) | [lanes.uwon.workers.dev](https://lanes.uwon.workers.dev) — deep analysis, stems, MIDI and multitrack arrangement |
| CAM Studio | [ClassicBrandCo/CamStudio](https://github.com/ClassicBrandCo/CamStudio) | [Classic4440/CamStudio](https://github.com/Classic4440/CamStudio) | [camstudio.uwon.workers.dev](https://camstudio.uwon.workers.dev) — local-first browser studio |
| Cam Leinad | [Classic4440/camleinad](https://github.com/Classic4440/camleinad) | [ClassicBrandCo/camleinad](https://github.com/ClassicBrandCo/camleinad) | Cloudflare Pages — public artist website |
| camOS | [Classic4440/camOS](https://github.com/Classic4440/camOS) | [ClassicBrandCo/camOS](https://github.com/ClassicBrandCo/camOS) | [camos.uwon.workers.dev](https://camos.uwon.workers.dev) — private owner desk |

Lanes is the source of truth for this repository. Its mirror is downstream only; do not reverse this direction or copy another application's source/mirror mapping.

**Developer entry point for the whole system:**  
→ [camOS README](https://github.com/Classic4440/camOS/blob/main/README.md)

Canonical architecture map:  
→ **[docs/SYSTEM_MAP.md](docs/SYSTEM_MAP.md)**

Repository instructions → **[AGENTS.md](AGENTS.md)**

The running app's immutable version, release channel, commit SHA, build run, and UTC build time are available from the Build information control in the top navigation.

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

## Deploy (Cloudflare)

Install dependencies and build the Cloudflare Worker output:

```bash
npm install --no-package-lock --no-audit --no-fund
npm run build:cf
npx wrangler deploy --config .output/server/wrangler.json
```

Cloudflare Workers Builds should use build command npm run build:cf and deploy command npx wrangler deploy --config .output/server/wrangler.json.

---

## Testing

```bash
npm test
npm run check
npm run lint
npm run build
npm run build:cf
node --experimental-strip-types scripts/analyze-file.ts song.mp3
```

---

## Changelog

Release history and verification notes are maintained in [docs/CHANGELOG.md](docs/CHANGELOG.md).


## Shared creative-app account

LANES now exposes a Supabase email/password account control in the top navigation. It uses the same Supabase Auth project as NoteLab and CAM Studio:

- Supabase project: `adglpnjjavgohrriieme`
- Production origin: `https://lanes.uwon.workers.dev`
- Required public build variables: `VITE_SUPABASE_URL` and either `VITE_SUPABASE_PUBLISHABLE_KEY` (recommended) or `VITE_SUPABASE_ANON_KEY`
- Signup confirmation and password recovery return to the current LANES origin. This Supabase cloud-account session is separate from the app's Better Auth/Grok session; each has its own authorization boundary.

Use the same email/password credentials in LANES, NoteLab and CAM Studio. These are shared user identities, not a cross-domain browser session: each domain maintains its own session and may require its own sign-in. CAM OS remains a separate identity boundary.

The legacy Better Auth/Grok gate integration remains in the codebase for platform gate and connector flows. It is not the account identity used by the shared `lanes_projects` Supabase table. Project data ownership must use the verified Supabase Auth user ID, never a Better Auth/Grok ID or a client-supplied owner ID.

The DAW syncs project structure and MIDI snapshots to the private `lanes_projects` table after an idle debounce, with an explicit **Sync cloud** action and optimistic revision checks. Original audio is uploaded separately through **Upload media** to the private shared `creative-shared-assets` bucket; opening a cloud project on another device exposes **Download media** to restore missing audio. Waveform caches remain local. Each file is limited to 150 MiB, and transfer actions confirm estimated data usage before starting. The shared Supabase project must allow `https://lanes.uwon.workers.dev/**` in Auth → URL Configuration; keep `https://camos.uwon.workers.dev/**` excluded.


## Shared private file library

The shared Supabase project now contains a private `creative-shared-assets` bucket and owner-scoped `creative_shared_assets` metadata table for LANES, NoteLab and CAM Studio. Objects use the path format `{user_id}/{asset_id}/{filename}`, with a 150 MiB limit and authenticated-owner RLS. The bucket is not public. LANES now uploads and restores project audio through the shared bucket and records each asset in `creative_shared_assets`. NoteLab and CAM Studio have shared-library browsing/download flows. Importing a shared asset into each app's own project remains app-specific; do not describe end-to-end cross-app transfer as verified until it has been tested.
