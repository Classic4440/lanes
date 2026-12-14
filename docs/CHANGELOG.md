# Changelog

## 2026-12-14 — Add immutable build identity (0.2.10)
- Injected app name, semantic version, release channel, full commit SHA, CI/build identifier, and UTC build timestamp at build time.
- Added an accessible Build information disclosure in the top navigation so the running bundle reports its own identity.
- Build identity reads GitHub Actions metadata and Cloudflare Workers Builds metadata (WORKERS_CI_COMMIT_SHA and WORKERS_CI_BUILD_UUID), with explicit local markers for local builds.
- Added unit tests for GitHub, Cloudflare Workers Builds, and local build identity resolution.
- No audio/DSP engine behavior or project data model was changed.

## 2026-12-14 — Repair repository guidance, release gates, and Cloudflare build contract (0.2.9)
- Restored repository-wide engineering instructions at root AGENTS.md and removed the misleading docs/AGENTS.md placeholder.
- Rewrote docs/SYSTEM_MAP.md as the current Lanes architecture map; corrected NoteLab repository naming, dual Better Auth/Grok and Supabase cloud-account layers, local-first/cloud-sync status, Worker identity, and source-to-mirror release topology.
- Corrected README and docs/LANES-V2.md deployment, test, Worker, and project-persistence instructions; aligned docs/CLOUD_PROJECT_SYNC.md with the current NoteLab repository name.
- Added the missing npm test command and its test-only dependencies; CI now runs the existing TypeScript and script regression suites before type checking and builds.
- Added an explicit Cloudflare build/deploy script pair; CI now verifies the cloudflare_module build output for Worker lanes.
- Changed mirror synchronization to workflow_run gating: it waits for LANES CI and Release specification gate to pass for the exact source SHA, confirms that SHA is still current main, then attempts a fast-forward-only mirror push.
- CI verification on 515ce248231741fca66fa043a625ec4bb96329a9: 294/294 tests passed, type-check passed, lint passed, standard production build passed, Cloudflare production build passed, and release-spec gate passed.
- Mirror synchronization then failed at credential validation because the runner received an empty CLASSIC4440_LANES_SYNC_PAT. No mirror push occurred and no Cloudflare deployment is claimed.
- Cloudflare Workers Builds is still misconfigured: it watches Classic4440/lanes rather than the designated classicbrandco/lanes mirror, uses a build token tied to a deleted Cloudflare API token, and has stale build/deploy commands.

