# CAM Ecosystem — System Map

**Last updated:** 2026-11-25  
**Canonical copy lives in NoteLab2:** https://github.com/Classic4440/NoteLab2/blob/main/docs/SYSTEM_MAP.md

This is a mirror for convenience inside the lanes repo.

## The Four Repos

| Repo | Visibility | Role |
|------|------------|------|
| **NoteLab2** | Private | Creation + Learning workspace (FL Studio focused) |
| **lanes** (this) | Public | Deep audio analysis + editable multi-track studio |
| **camleinad** | Private | Public artist website & brand presence |
| **camOS** | Public | Private owner desk (tasks, ledger, vault, lab, brand, music) |

> `camleinad-public` is archived. **Do not use it.** Active public-site work is in the private `camleinad` repo.

## Intended Flow

```
NoteLab2 (create / learn / generate)
    ↓  "Send to Lanes" (postMessage + lz-string; SMF preferred)
lanes (analyse / edit / stems / MIDI / bounce)
    ↓  hand-off
camOS Music workspace (manage release)
    ↓  publish
camleinad (public artist site)
```

## Handshake environment variables (required)

Set these in Cloudflare (and local `.env`) or the postMessage origin check fails.

| App | Variable | Value |
|-----|----------|--------|
| NoteLab2 | `VITE_LANES_URL` | `https://lanes.uwon.workers.dev` |
| lanes | `VITE_NOTELAB_URL` | `https://notelab.uwon.workers.dev` |

Worker name in Nitro (`vite.config.ts` → `cloudflare.wrangler.name`) is **`lanes`**.

## Status (2026-11-25)

- Send to Lanes MIDI handshake verified live on mobile (all tracks).
- Vite 8 + TanStack Start 1.169 + Nitro RC build path is the current lanes stack.
- `lz-string` is required for the NoteLab payload.

See the full document in NoteLab2 for security rules and Supabase notes.


## Shared authentication boundary (2026-11-30)

Production origins confirmed by the owner:
- LANES: `https://lanes.uwon.workers.dev`
- NoteLab2: `https://notelab.uwon.workers.dev`
- CAM Studio: `https://camstudio.uwon.workers.dev`
- CAM OS: `https://camos.uwon.workers.dev`

**Current implementation is not yet a shared Supabase login.** LANES currently runs its own Better Auth server at same-origin `/api/auth/*`, backed by its configured database and federated through the Grok auth broker. Its sessions are app-origin cookies; it does not currently consume the shared Supabase Auth session used by NoteLab2 and CAM Studio.

The owner's intended identity boundary is:
- NoteLab2 + CAM Studio: shared Supabase Auth project `adglpnjjavgohrriieme`.
- LANES: now joins that shared identity for account sign-in. Its IndexedDB DAW persistence is still local-only; the separate Supabase project helper has not yet been connected to the controller autosave path.
- CAM OS: separate central operating-system identity and session boundary. Never add `https://camos.uwon.workers.dev` to the creative apps' shared Supabase Auth redirect allow-list or share its privileged session material.

The shared Supabase Auth redirect allow-list should not include LANES until the LANES auth migration is ready. LANES's current OAuth callback/trusted-origin configuration belongs to its own Better Auth deployment and must be configured separately.

New NoteLab2 accounts use real email addresses and can share credentials with LANES and CAM Studio. Legacy username-derived accounts (`<username>@notelab.com`) still need a deliberate migration/linking process.

This section records the current shared Supabase account implementation. The Better Auth/Grok layer was retained for platform gate integration, and no CAM OS credentials are shared.


## Shared creative-app identity — implementation status (2026-11-30)

- LANES now has an email/password account control backed by the shared Supabase Auth project `adglpnjjavgohrriieme`.
- Production origin: `https://lanes.uwon.workers.dev`.
- Required Cloudflare Pages/Workers build variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Both are public browser configuration; never place a service-role/secret key in a Vite variable.
- Sign-up writes a username to Supabase user metadata and explicitly redirects confirmation to `window.location.origin`. Password recovery also redirects to the current origin.
- The account control uses Supabase Auth session state; the existing `lanes_projects` data helper verifies the current Supabase user with `auth.getUser()` and scopes reads/writes by that user id.
- The Better Auth/Grok integration remains for platform gate identity and connector access. It is not the identity used by the shared Supabase project table.
- This provides the same Supabase user identity and credentials across LANES, NoteLab2 and CAM Studio, but not a shared browser cookie/session across the three origins.
- CAM OS remains separate.
- LANES DAW project persistence still uses IndexedDB in `src/lib/daw/persistence.ts`; the separate Supabase project helper in `src/lib/db.ts` is not yet wired into the DAW controller. Cloud project sync and audio asset transfer remain unfinished.
- Account UI and session changes have been pushed; the new LANES CI workflow runs typecheck, lint and production build. Cloudflare runtime sign-in and cross-app session tests remain outstanding.
