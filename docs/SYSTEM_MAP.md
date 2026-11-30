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
| lanes | `VITE_NOTELAB_URL` | `https://notelab2.uwon.workers.dev` |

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
- LANES: intended to join that shared identity, but migration is not implemented. Do not claim it is shared until its Better Auth session, user IDs, data ownership, and server-side authorization are deliberately migrated or bridged.
- CAM OS: separate central operating-system identity and session boundary. Never add `https://camos.uwon.workers.dev` to the creative apps' shared Supabase Auth redirect allow-list or share its privileged session material.

The shared Supabase Auth redirect allow-list should not include LANES until the LANES auth migration is ready. LANES's current OAuth callback/trusted-origin configuration belongs to its own Better Auth deployment and must be configured separately.

NoteLab2 currently uses username-derived synthetic emails (`<username>@notelab.com`), which also needs a deliberate identity contract before it can be considered equivalent to CAM Studio's email/password account flow.

This section records verified code architecture and the owner's target. No LANES auth runtime code was changed in this documentation update.
