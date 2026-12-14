# Changelog

## 2026-12-14 — Enforce 44px shell and control hit areas (0.2.11)
- Added a global 44×44 CSS-pixel minimum hit area for native buttons, ARIA buttons, sliders, and range inputs.
- Increased the shell header height to 44px and the Build information disclosure to a 44×44 target.
- Corrected the account-control handoff label from the retired NoteLab2 name to NoteLab.
- No audio engine, project schema, or DSP behavior was changed.
- Corrected the ecosystem repository map so NoteLab and CAM Studio point to their actual ClassicBrandCo source repositories and Classic4440 deployment mirrors; documented the distinct mappings for all five CAM applications.
- Replaced the obsolete four-repository README summary with the five-app source/mirror matrix and linked the canonical changelog instead of repeating stale release notes.
- Clarified that the 2026-12-12 Cloudflare audit observed a Wrangler deployment but did not verify Workers Builds repository/token settings or current live cloud-sync behavior.
- Updated the mirror workflow to skip stale tested SHAs through explicit step outputs and to verify the destination main SHA after a successful push.

## 2026-12-14 — Add immutable build identity (0.2.10)
- Injected app name, semantic version, release channel, full commit SHA, CI/build identifier, and UTC build timestamp at build time.
- Added an accessible Build information disclosure in the top navigation so the running bundle reports its own identity.
- Build identity reads GitHub Actions metadata and Cloudflare Workers Builds metadata (WORKERS_CI_COMMIT_SHA and WORKERS_CI_BUILD_UUID), with explicit local markers for local builds.
- Added unit tests for GitHub, Cloudflare Workers Builds, and local build identity resolution.
- Verification on source commit 4f51d47c2a90909773e872915d1e319dfe69d2ee: 297/297 tests passed, type-check passed, lint passed, standard production build passed, Cloudflare production build passed, and release-spec gate passed.
- Mirror sync passed the exact-SHA mandatory-check gate but stopped because CLASSIC4440_LANES_SYNC_PAT was empty in the source Actions runner. No mirror push or Cloudflare deployment is claimed.

## 2026-12-14 — Repair repository guidance, release gates, and Cloudflare build contract (0.2.9)
- Restored repository-wide engineering instructions at root AGENTS.md and removed the misleading docs/AGENTS.md placeholder.
- Rewrote docs/SYSTEM_MAP.md as the current Lanes architecture map; corrected NoteLab repository naming, dual Better Auth/Grok and Supabase cloud-account layers, local-first/cloud-sync status, Worker identity, and source-to-mirror release topology.
- Corrected README and docs/LANES-V2.md deployment, test, Worker, and project-persistence instructions; aligned docs/CLOUD_PROJECT_SYNC.md with the current NoteLab repository name.
- Added the missing npm test command and its test-only dependencies; CI now runs the existing TypeScript and script regression suites before type checking and builds.
- Added an explicit Cloudflare build/deploy script pair; CI now verifies the cloudflare_module build output for Worker lanes.
- Changed mirror synchronization to workflow_run gating: it waits for LANES CI and Release specification gate to pass for the exact source SHA, confirms that SHA is still current main, then attempts a fast-forward-only mirror push.
- The source CI, release gate, mirror credential, and Cloudflare Workers Builds state are tracked in this release record; no deployment is claimed until the mirror and live Worker SHA match.

