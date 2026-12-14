# Lanes engineering instructions

These instructions apply to the entire repository. Read this file before making changes.

## Canonical project context

- Read README.md, docs/SYSTEM_MAP.md, and relevant design/technical documents before editing.
- Read docs/RELEASE_VERSIONING_STANDARD.md before any build-worthy change.
- Lanes is a React 19, Vite 8, TanStack Start, and Nitro application deployed as the Cloudflare Worker named lanes at https://lanes.uwon.workers.dev.
- The Worker name is configured in vite.config.ts. Do not rename it or point it at another environment without an explicit request.
- IndexedDB is the local source of truth for DAW projects and source audio. Supabase cloud project snapshots and private media storage are optional, authenticated features; preserve their ownership and RLS boundaries.
- Lanes currently has two distinct account/session layers: its Better Auth app session federates through the Grok auth broker, while the Supabase Auth account control is used for cloud project/shared-library access. Do not assume one session automatically authorizes the other.
- Keep the audio analysis, DSP, Web Audio rendering, MIDI, project persistence, and editor handoff behavior intact unless the task explicitly requires changing them.

## Repository and release authority

- Source of truth and CI repository: Classic4440/lanes, branch main.
- CI/deployment mirror: classicbrandco/lanes.
- Synchronization direction is one-way: Classic4440/lanes main to classicbrandco/lanes main.
- The exact source repository Actions secret is CLASSIC4440_LANES_SYNC_PAT. Never substitute another project's secret.
- The mirror workflow must remain fast-forward-only and must not force-push or rewrite destination history.
- Mirror synchronization is permitted only after both LANES CI and Release specification gate have completed successfully for the exact source commit.
- A successful GitHub push or CI run is not proof of Cloudflare deployment. Verify the Worker deployment/version and live app identity separately.
- Never print, request, commit, or place credentials in Vite variables, source files, documentation, logs, or build artifacts.

## Engineering requirements

- Preserve existing changes from other agents and developers. Inspect the current main head and relevant files before editing; do not replace whole components or documents when a focused edit is sufficient.
- Use strict TypeScript. Keep runtime code typed and avoid unsafe casts, placeholder implementations, and dead controls.
- Prefer existing state, component, and styling patterns. Do not introduce a second audio engine, state store, or project schema.
- Keep the app local-first and responsive. Desktop and mobile must remain usable; touch controls must retain at least 44 by 44 CSS pixels where practical.
- Keep the mobile floating transport safe-area-aware, the desktop transport sticky, and the track-control column pinned while the arrangement scrolls.
- Do not add a control unless it has a real working action. Add regression tests for behavior changes.

## Commands and verification

- Node.js 22 is the CI runtime.
- Install in CI with npm install --no-package-lock --no-audit --no-fund. This repository currently has no package-lock.json.
- npm test runs the Node test suite, including TypeScript tests through Node's type-stripping support.
- npm run check, npm run lint, npm run build, and npm run build:cf are required release checks.
- npm run build:cf must produce the Cloudflare Nitro output for Worker lanes.
- Keep CI and release-spec workflows enabled. The mirror workflow must wait for both mandatory workflows for the same SHA before pushing.
- Do not claim browser, device, Cloudflare, or live deployment verification unless that verification was actually performed and the deployed SHA/version matches the intended release.

## Documentation placement

- Keep repository-wide agent instructions in this root AGENTS.md.
- Keep architecture in docs/SYSTEM_MAP.md; workspace behavior in docs/LANES-V2.md; tempo research in docs/TEMPO-NOTES.md; cloud sync details in docs/CLOUD_PROJECT_SYNC.md; release history in docs/CHANGELOG.md.
- Keep README.md as the user/developer entry point and link to the canonical documents above.
- Update documentation when implementation, deployment configuration, or release procedure changes. Remove stale names, paths, commands, and claims rather than copying them forward.

## App Builder compatibility

The optional Grok/App Builder brand-card checks remain part of this repository's platform integration. Their pending marker is /workspace/.grok/og-pending and its suppression expires after 10 minutes. The marker does not change application runtime behavior.

6. **Brand-asset pass**
When a task requires a custom share card, keep the card-generation work scoped to the brand pass and let the normal source/build work continue. The pass owns the marker at /workspace/.grok/og-pending, which expires after 10 minutes if the pass is interrupted. The pass must self-check its own output with the repository brand-check script before reporting completion. Do not block the parent release verification on the background brand pass: no wait_tasks or get_task_output; report any remaining asset verification honestly.

7. **Release verification**
Continue with the repository's mandatory test, type-check, lint, production-build, and Cloudflare-build gates. A pending brand marker is not a substitute for passing these checks.
