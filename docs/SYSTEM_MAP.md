# Lanes system map

**Last updated:** 2026-12-14

This is the Lanes-specific architecture source. Keep repo topology, runtime, identity, and deployment facts aligned with the actual source and Cloudflare configuration.

## Repository and release topology

| Purpose | Repository / target | Authority |
|---|---|---|
| Source of truth and CI | [Classic4440/lanes](https://github.com/Classic4440/lanes), branch main | Authoritative source |
| Deployment/CI mirror | [ClassicBrandCo/Lanes](https://github.com/ClassicBrandCo/Lanes), branch main | One-way mirror; never edit as source |
| Production Worker | Worker name lanes | Cloudflare deployment target |
| Live application | https://lanes.uwon.workers.dev | Verify deployed version and SHA after release |

The only permitted synchronization direction is Classic4440/lanes main → classicbrandco/lanes main. The source workflow is .github/workflows/sync-classicbrandco.yml and uses the exact repository Actions secret CLASSIC4440_LANES_SYNC_PAT. It must synchronize only the exact source SHA after both LANES CI and the release-spec gate pass. The push must be fast-forward-only.

## Lanes application architecture

- **Frontend/runtime:** React 19, Vite 8, TanStack Start/Router, and Nitro.
- **Cloudflare target:** Nitro preset cloudflare_module; Worker name lanes is pinned in vite.config.ts.
- **Studio:** local-first audio analysis, editable multi-track arrangement, stem separation, MIDI conversion, and mix/export.
- **Editor:** vendored AudioMass in public/audiomass, hosted in an iframe and connected through the editor bridge and handoff modules.
- **Audio/DSP:** analysis and DSP live under src/lib/audio; DAW project types, operations, persistence, MIDI, and rendering live under src/lib/daw.
- **Local persistence:** IndexedDB remains the local source of truth for project state, audio assets, and waveform cache.
- **Optional cloud persistence:** signed-in users can sync project manifests to the shared Supabase project. Original audio is transferred only through explicit upload/download actions using the private creative-shared-assets bucket. Cloud sync does not replace local IndexedDB behavior.
- **Build identity:** scripts/build-info.mjs injects app name, package version, release channel, full commit SHA, CI/build identifier, and UTC build timestamp into the bundle. The top-navigation Build information disclosure reads the identity from the running bundle.

## Related CAM applications

| Application | Repository | Production origin | Relationship to Lanes |
|---|---|---|---|
| NoteLab | Source/CI: [ClassicBrandCo/NoteLab](https://github.com/ClassicBrandCo/NoteLab); mirror: [Classic4440/NoteLab](https://github.com/Classic4440/NoteLab) | https://notelab.uwon.workers.dev | Sends MIDI/project material to Lanes |
| CAM Studio | Source/CI: [ClassicBrandCo/CamStudio](https://github.com/ClassicBrandCo/CamStudio); mirror: [Classic4440/CamStudio](https://github.com/Classic4440/CamStudio) | https://camstudio.uwon.workers.dev | Shares the creative-app Supabase account and private asset library |
| CAM OS | Source: [Classic4440/camOS](https://github.com/Classic4440/camOS); mirror: [ClassicBrandCo/camOS](https://github.com/ClassicBrandCo/camOS) | https://camos.uwon.workers.dev | Separate operating-system identity boundary |
| Cam Leinad | Source: [Classic4440/camleinad](https://github.com/Classic4440/camleinad); mirror: [ClassicBrandCo/camleinad](https://github.com/ClassicBrandCo/camleinad) | Cloudflare Pages | Public artist and release presence |

Use the current NoteLab repository name in new documentation and links. The archived camleinad-public repository is not the active artist-site source.

## NoteLab ↔ Lanes handoff

The handoff uses the browser postMessage bridge and lz-string compression; Standard MIDI Files are preferred when applicable.

| App | Variable | Value |
|---|---|---|
| NoteLab | VITE_LANES_URL | https://lanes.uwon.workers.dev |
| Lanes | VITE_NOTELAB_URL | https://notelab.uwon.workers.dev |

The NoteLab origin allow-list is exact-match and payload validation is mandatory. Never use hostname substring or suffix matching to accept additional workers.dev origins; do not weaken validation to make a handoff appear to work.

## Identity and data boundaries

Lanes currently has two distinct account/session layers; do not conflate them:

1. **Application session:** Better Auth is mounted at /api/auth/*. It federates Google and X sign-in through the shared Grok auth broker. Each app owns its own same-origin Better Auth session; this is not a shared cross-origin cookie. The deployed app receives per-app GROK_AUTH_* credentials, BETTER_AUTH_URL, BETTER_AUTH_SECRET, and DATABASE_URL when this layer is enabled. The current .grok/app-env.json sets VITE_AUTH_ENABLED=false by default for the workspace's dev-user mode.
2. **Cloud account:** The Lanes Supabase account control connects to the shared creative-app Supabase Auth project adglpnjjavgohrriieme for cloud project snapshots and shared-library access. NoteLab and CAM Studio also use this Supabase Auth project. This is a separate session from Lanes Better Auth/Grok; one session does not automatically authorize the other.

- Lanes local IndexedDB persistence remains available without either cloud account session.
- Browser Supabase configuration uses VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or the legacy public VITE_SUPABASE_ANON_KEY). Never expose SUPABASE_SERVICE_ROLE_KEY or any server credential through VITE_*.
- Project rows and shared asset metadata must remain owner-scoped by authenticated user identity and RLS. Never trust a client-supplied owner ID.
- CAM OS remains outside this creative-app Supabase Auth project. Do not add its origin to the creative-app Auth redirect allow-list.
- Cloud manifest sync and original-media transfer are separate capabilities; see docs/CLOUD_PROJECT_SYNC.md for current behavior and verification steps.

## CI, build, and deployment

1. Push the complete, versioned change to Classic4440/lanes main.
2. LANES CI runs npm test, type checking, lint, the standard production build, and the Cloudflare production build.
3. The release-spec workflow validates SemVer and the changelog entry.
4. Only after both workflows pass for the exact source SHA may the mirror workflow push that SHA to classicbrandco/lanes main. Divergent history must fail closed.
5. The designated deployment mirror is classicbrandco/lanes. Cloudflare Workers Builds must be connected to that mirror, use npm run build:cf, and deploy with npx wrangler deploy --config .output/server/wrangler.json.
6. The currently observed Cloudflare build configuration is not aligned: it is connected to the Classic4440 source repo instead of the designated ClassicBrandCo mirror, uses a `camstudio build token` backed by a deleted/rolled Cloudflare API token, uses generic rather than Cloudflare-specific build/deploy commands, and has a mis-cased `ViTE_SUPABASE_URL` variable. The last confirmed Worker deployment is version 33 from 2026-12-04; no 0.2.12 deployment SHA is verified. The 2026-12-12 API audit confirms deployment metadata only; the token, repository, and command mismatch comes from the separate Workers Builds settings review. Correct the account-side configuration before treating a future source/mirror sync as a live deployment.
7. Verify Cloudflare's build/deployment metadata, Worker version, live app version, and deployed SHA. A successful GitHub workflow or mirror push alone is not a deployment confirmation.

See AGENTS.md for repository-wide engineering rules and docs/RELEASE_VERSIONING_STANDARD.md for the release checklist.
