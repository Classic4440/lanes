# Changelog

## 2026-12-14 — Lock NoteLab handoff to exact trusted origins (0.2.12)
- Replaced permissive workers.dev hostname substring matching with an exact-origin allowlist for NoteLab → Lanes postMessage messages.
- Added regression tests for approved production/local origins and malicious lookalike subdomains.
- Extended npm test to execute the editor-origin security tests.
- Preserved the configured VITE_NOTELAB_URL and VITE_NOTELAB_ORIGINS allowlist inputs; unlisted origins are rejected.
- This ports the focused security fix from open PR #2 without importing that PR's superseded CI/build changes.
- Verification on source commit 64f345c263a8ca876cf8739d8be6191cdd1f1f15: 300/300 tests passed, including the new exact-origin tests; type-check, lint, standard production build, Cloudflare production build, and release-spec gate passed.
- Mirror promotion passed the exact-SHA and current-main gates, then failed at mirror credential validation because CLASSIC4440_LANES_SYNC_PAT was empty in the source Actions runner. The mirror push and destination-SHA verification were skipped.
- Cloudflare Workers Builds failed before compilation because the configured build token references a deleted/rolled Cloudflare API token. No deployment is claimed.

## 2026-12-14 — Enforce 44px shell and control hit areas (0.2.11)
- Added a global 44×44 CSS-pixel minimum hit area for native buttons, ARIA buttons, sliders, and range inputs.
- Increased the shell header height to 44px and the Build information disclosure to a 44×44 target.
- Corrected the account-control handoff label from the retired NoteLab2 name to NoteLab.
- Verification on source commit 0f45fb49f1aacf31af1dd592a48f80e0696fedcd: 297/297 tests passed; type-check, lint, standard production build, Cloudflare production build, and release-spec gate passed.
- Mirror sync passed the exact-SHA mandatory-check gate and current-main check, then stopped because CLASSIC4440_LANES_SYNC_PAT was empty in the source Actions runner. No mirror push or Cloudflare deployment is claimed.
- Corrected the five-app repository map: NoteLab and CAM Studio are sourced from ClassicBrandCo and mirrored to Classic4440; Lanes remains sourced from Classic4440 and mirrored to ClassicBrandCo. CAM OS and Cam Leinad mappings are also documented.
- Hardened mirror promotion with an explicit freshness output, exact source-SHA push, and post-push destination SHA verification. Stale commits now skip credential validation and all mirror operations.
- Completed README cleanup: replaced the stale dated changelog copy with the canonical docs/CHANGELOG link and corrected the shared-library status.
- Added the downstream mirror destinations for CAM OS and Cam Leinad to the Lanes system map, completing all five application mappings.
- Clarified that the Cloudflare API audit and Workers Builds settings review are separate evidence sources.
- No audio engine, project schema, or DSP behavior was changed.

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

