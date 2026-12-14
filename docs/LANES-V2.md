# LANES v2

LANES is now an editable, saved-in-your-browser studio instead of a read-only analyser.

## What changed

**Projects (local-first with optional cloud sync).** IndexedDB remains the source of truth for the project, original audio, analysis and waveform cache. Signed-in users can sync project manifests to the shared private Supabase project. Original audio is uploaded only through the explicit Upload media action and can be restored with Download from cloud. Refreshing the page reopens the last local project. New, Open, Save (Ctrl+S, plus autosave), Save as, Rename, Delete, and a `.lanes.json` project file (edits + analysis, no audio; missing audio can be relinked).

**Timeline.** Time and bar rulers, zoom (buttons, `+`/`-`, Ctrl+wheel), playhead you can click/drag, per-track rows with mute/solo/volume/pan/meters. Clips: click to select, shift-click or drag a box to multi-select, drag to move (also between compatible tracks), drag edges to trim, `S` split at the playhead, `Ctrl+D` duplicate, `Del` delete, double-click to rename, arrows to nudge, full undo/redo. Snap: off, 1/4, 1/2, 1 beat, 1 bar, anchored on the (editable) BPM and first beat.

**Playback.** One engine drives the playhead and the audio. The same graph is used to export, so a bounce matches what you hear.

**Better analysis** (runs in a Web Worker). Log-band onset detection, tempo with a prior and octave handling, dynamic-programming beat tracking with a fitted grid, tuning-aware chroma, key from two profile sets, beat-synchronous chords with Viterbi smoothing (maj/min/7/maj7/min7/sus/dim), 3-vs-4 meter and downbeat from accents plus chord changes, drum hits with bleed rejection, YIN bass notes, bar-level section segmentation. Confidence is shown, alternatives are one click away, and BPM/key/first-beat can all be corrected by hand (a re-analyse keeps your corrections).

**Stems.** "Separate stems" splits the mix into drums / bass / vocals / other (model-free: harmonic/percussive separation + register + stereo position). The four stems add back to the original, the mix is muted, and the lanes are re-read from the stems. Import your own stems with "Audio" or by dropping files.

**MIDI.** "Convert to MIDI tracks" turns the detected drums, bass line and chords into editable, audible MIDI tracks (double-click to add a note, drag vertically to change pitch, arrows to transpose).

**Export.** Mix WAV, one WAV per audio track, selected clips only, `.mid`, project file.

## Workspace ergonomics (Apple HIG)

- Desktop transport is anchored in a frosted top header; the left track-control column is a collapsible track-selection sidebar and stays pinned while the arrangement scrolls horizontally.
- Mobile keeps the transport in a safe-area-aware floating bottom pill. The arrangement scrolls independently underneath it and reserves bottom clearance.
- Mute, solo, volume, pan, and track selection use touch targets designed around a 44px minimum hit area. Dense clip and analysis data remains in the arrangement rather than being replaced by oversized cards.

## CI mirror synchronization

- Classic4440/lanes is the source of truth; classicbrandco/lanes is the one-way CI mirror.
- The source repository workflow `.github/workflows/sync-classicbrandco.yml` uses the repository Actions secret `CLASSIC4440_LANES_SYNC_PAT` (exact uppercase spelling). It performs a fast-forward-only push to the mirror's `main` branch and never force-pushes divergent history.
- Configure the secret in `Classic4440/lanes` → Settings → Secrets and variables → Actions. The token needs repository Contents read/write access to `ClassicBrandCo/Lanes`.

## Deploying to Cloudflare Workers

The production deployment target is Cloudflare Workers. Install dependencies with npm install --no-package-lock --no-audit --no-fund, then run npm run build:cf. The build:cf script explicitly sets NITRO_PRESET=cloudflare_module and WORKERS_CI=1; npm run deploy:cf additionally invokes Wrangler.

The Worker name is pinned to lanes in vite.config.ts so Cloudflare deploys to lanes.uwon.workers.dev. In Cloudflare Workers Builds use build command npm run build:cf and deploy command npx wrangler deploy --config .output/server/wrangler.json.

## Testing

```
npm test
npm run check
npm run lint
npm run build
npm run build:cf
node --experimental-strip-types scripts/analyze-file.ts song.mp3    # analyse a real file
```

The test command runs the TypeScript Node test suite and script-level regression tests. CI runs the same test command before type checking and both production builds.

Tests cover edit operations and undo/redo, IndexedDB persistence across a simulated reload, project-file round trip, the Web Audio graph rendered offline, MIDI export, DSP accuracy on synthetic music, and stem separation.

Measured on synthetic tracks (old analyser -> new): tempo exact on 25/42 -> 41/42; key 7/24 -> 24/24; chord accuracy 64% -> 100%; kick F-score 81% -> ~99%; snare precision 29% -> 100%.

## Known limits (please read)

- **Not yet clicked through in a real browser.** The environment this was built in has no browser. The interaction logic is covered by tests and the app builds, type-checks and server-renders, but expect to find rough edges in the canvas UI on first use.
- **Accuracy numbers are from synthetic music.** Real recordings are harder. Use `scripts/analyze-file.ts` on tracks whose BPM/key you know and send the results back so the thresholds can be tuned.
- **Stems are signal-processing, not a neural network.** Drums and bass isolate reasonably; "vocals" is the centre-panned mid-range harmonic content, so on mono tracks it also contains other mid-range instruments. A model-based separator can be plugged in through the `StemSeparator` interface in `src/lib/audio/separate.ts`.
- Detected lanes (kick/snare/...) are visual and silent until converted to MIDI.
- Looping, effects/plug-ins, tempo-changing grids, a velocity lane and a full piano-roll window are not implemented.
- The project file does not embed audio.
- IndexedDB remains local-first; cloud project manifests and explicit media upload/download are documented in docs/CLOUD_PROJECT_SYNC.md. Live end-to-end cloud verification is separate from unit-test and build results.
