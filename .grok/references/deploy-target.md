# Build & deploy target

## Production target

Lanes production runs on the Cloudflare Worker named lanes at https://lanes.uwon.workers.dev.

- Source of truth and CI: Classic4440/lanes, branch main.
- Designated deployment mirror: classicbrandco/lanes, branch main.
- Synchronization is one-way from source to mirror and must wait for LANES CI plus the release-spec gate to pass for the exact SHA.
- Cloudflare Workers Builds must consume the designated mirror, not bypass the tested mirror by building directly from the source repository.

## Build commands

The generic npm run build currently falls back to the Vercel Nitro preset when no target is specified. That fallback is not the Lanes production target; use npm run build:cf for the Cloudflare Worker artifact. For the production Cloudflare artifact, always use:

```bash
npm run build:cf
```

This invokes scripts/build-cf.mjs, which sets WORKERS_CI=1 and NITRO_PRESET=cloudflare_module before running the production build. The Worker name is pinned to lanes in vite.config.ts and the output configuration is .output/server/wrangler.json.

Cloudflare Workers Builds should use:

- Build command: npm run build:cf
- Deploy command: npx wrangler deploy --config .output/server/wrangler.json
- Branch: main
- Repository: classicbrandco/lanes

Do not use npm ci in this repository; it has no package-lock.json. Use npm install --no-package-lock --no-audit --no-fund.

## Development and preview

- Vite dev server binds to 0.0.0.0:8080.
- Vite preview binds to 127.0.0.1:8081.
- Nitro is enabled for build and preview, not the Vite dev server. Preserve serverDir: ./server and grokPwaPlugin().
- Use node scripts/preview.mjs restart to stop any stale :8081 preview and serve the current build. Use node scripts/preview.mjs stop when finished.

## Current account-side blocker

The Cloudflare Workers Builds configuration last inspected was connected to Classic4440/lanes rather than the designated classicbrandco/lanes mirror. It uses a build token named `camstudio build token` whose referenced Cloudflare API token has been deleted or rolled; the Lanes build for source SHA 64f345c263a8ca876cf8739d8be6191cdd1f1f15 failed before compilation with that error. Its configured commands are `npm run build` and `npx wrangler deploy`, not the Cloudflare-specific commands above. The environment key `ViTE_SUPABASE_URL` is also mis-cased; use `VITE_SUPABASE_URL` (the source currently has a hard-coded URL fallback, but the account variable should still be corrected). The last confirmed Worker deployment remains version 33 from 2026-12-04; no 0.2.12 deployment or matching deployed SHA is verified. Until the GitHub connection, dedicated least-privilege Lanes build token, environment key, and commands are corrected in the Cloudflare account, a successful GitHub mirror sync is not proof of deployment.

Never put Cloudflare API tokens, build-token secrets, Supabase service-role keys, or other credentials in repository files or VITE_* variables.
