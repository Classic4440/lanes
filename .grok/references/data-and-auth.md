# Data and authentication — Lanes

This file describes the current Lanes implementation. Do not apply generic Grok template assumptions about Neon, a shared browser session, or a single auth provider without checking the code.

## Data ownership

- **Local DAW data:** IndexedDB is the source of truth for project state, original audio, analysis arrays, and waveform caches. Local editing and saving must continue to work without a network connection.
- **Cloud project manifests:** the Supabase table lanes_projects stores versioned project snapshots for signed-in cloud-account users. The manifest is not a replacement for local IndexedDB.
- **Shared media:** original audio is uploaded only after the user explicitly confirms Upload media. Metadata is stored in creative_shared_assets and the private creative-shared-assets bucket stores the bytes.
- **RLS:** project rows are scoped by user_id = auth.uid(); shared asset metadata and storage paths must remain owner-scoped. Never trust a client-supplied owner ID.
- The detailed sync, revision conflict, media transfer, and current verification status live in docs/CLOUD_PROJECT_SYNC.md.

## Two separate account/session layers

Lanes has two distinct identity systems. A user signed into one is not automatically signed into the other.

### Better Auth application session

- Better Auth is served by this app at /api/auth/* (see src/lib/auth/server.ts and src/routes/api/auth/$.ts).
- Google and X sign-in federate through the shared Grok auth broker. Each application owns its own same-origin Better Auth session; there is no cross-origin shared cookie.
- The deployed environment may provide GROK_AUTH_ISSUER, GROK_AUTH_CLIENT_ID, GROK_AUTH_CLIENT_SECRET, BETTER_AUTH_URL, BETTER_AUTH_SECRET, and DATABASE_URL. These are server-side settings/secrets, never VITE_* variables.
- The current .grok/app-env.json sets VITE_AUTH_ENABLED=false for the workspace's default dev-user mode. Do not infer production auth state from this local default.
- Better Auth persistence uses the server database configuration in src/lib/auth/server.ts. PGLite is the local/preview fallback; a deployed Postgres connection is used when DATABASE_URL is provided.
- Server-only auth code must never be imported into browser modules. Use the existing client, use-current-user hooks, and verified server middleware.

### Supabase cloud account

- The Supabase project adglpnjjavgohrriieme backs the creative-app cloud account and shared media library.
- Lanes exposes a separate Supabase account control for cloud sync/library features. NoteLab and CAM Studio also use the shared Supabase Auth project.
- Browser code may use VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or the legacy public VITE_SUPABASE_ANON_KEY. These are public client settings; RLS is the security boundary.
- SUPABASE_SERVICE_ROLE_KEY and other privileged keys are server-only. Never expose them through VITE_* or import them in browser code.
- Do not assume the Supabase cloud-account session authorizes Better Auth routes or vice versa.

## Migrations and server persistence

- The Better Auth schema is maintained under migrations/auth/0001_auth.sql.
- PGLite is implemented under src/lib/auth/pglite.ts and is used as the local/preview persistence fallback.
- Do not add Neon-specific migrations, a generic @/lib/db layer, or a new database driver without an explicit architecture decision.
- The Vite PGLite bootstrap hook is conditional on root-level migration files; do not assume every migration directory is automatically applied by npm run build.
- There is no npm run db:migrate script in the current package scripts. Do not document or invoke one unless it is deliberately implemented and tested.

## Security rules

- Scope every cloud row and storage operation to the authenticated owner and preserve the existing RLS policies.
- Never accept user_id or owner_id from a client as proof of identity.
- Keep server credentials in server-only Cloudflare secrets. Never use a service-role key in browser code or a VITE_* variable.
- Keep the two session systems explicit in UI and server authorization. Never silently bridge or elevate one session based on the other.
