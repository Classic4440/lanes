# LANES cloud project snapshots

**Status:** project snapshot sync and explicit private-media upload/download implementation pushed; automated CI passed on source commit 64f345c263a8ca876cf8739d8be6191cdd1f1f15 (300/300 tests, including exact-origin security tests, plus type-check, lint, standard build, and Cloudflare build). Live-browser verification and deployment remain pending because the source-to-mirror PAT and Cloudflare Workers Builds account configuration are blocked.

## What syncs

LANES keeps its audio engine and source media local-first:

- IndexedDB remains the source of truth for local project state, analysis cache, original audio blobs, and waveform peaks.
- When a user is signed into the shared creative-app Supabase Auth project, LANES mirrors a versioned project manifest to `public.lanes_projects`.
- The manifest contains the versioned project JSON: project settings, tracks, clips, asset descriptors, markers, and MIDI/event clip data.
- Explicit media upload stores the audio in the shared private `creative-shared-assets` bucket and registers metadata in `creative_shared_assets` with `source_app = 'lanes'` and the local project ID.
- Analysis arrays and waveform caches remain local. Original audio bytes are copied to cloud storage only when the user explicitly confirms **Upload media**.
- A project restored on another device can load its arrangement and metadata. Audio assets previously uploaded can be restored with **Download from cloud**; assets never uploaded must be relinked or imported.

## Identity and row security

- Shared Auth project: `adglpnjjavgohrriieme`.
- NoteLab and CAM Studio use the shared Supabase Auth identity for app sign-in. LANES has a Supabase account control connected to the same project for cloud sync, but its main application gate/server session still uses Better Auth/Grok. LANES therefore has two account/session layers today; a single-session migration or identity bridge is not complete.
- CAM OS is separate and must not be added to this Auth project.
- `lanes_projects` is protected by RLS policies for authenticated users. Every row is owned by `user_id = auth.uid()`.
- The browser uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or the legacy public anon key). No service-role key is used in the browser.
- The Cloudflare runtime secret `SUPABASE_SERVICE_ROLE_KEY` is a backend-only credential. It must never be exposed through a `VITE_*` variable or imported by browser modules. The current LANES Supabase data paths use the signed-in user's browser client and RLS; the repository does not currently initialize a service-role Supabase client.
- The designated LANES Supabase administrator is `camallmayrecords@gmail.com`. Its authorization claim is stored in Supabase Auth `app_metadata.app_role = 'admin'` (server-managed, not user-editable metadata).
- Admin RLS policies grant that role full CRUD over `lanes_projects`, LANES rows in `creative_shared_assets` (`source_app = 'lanes'`), and objects in `creative-shared-assets` whose path segment identifies the `lanes` app. Other apps' shared assets and unrelated Supabase tables remain outside this grant.
- LANES also has a separate Better Auth/Grok application session. The Supabase administrator claim applies to the shared Supabase cloud-account identity and its RLS-protected LANES cloud resources; it does not automatically elevate the separate Better Auth session or create an admin dashboard.

## Stable local identity and conflict control

The `creative_shared_assets` table records the owner, source application, project ID, storage path, file name, MIME type, byte size, optional SHA-256 and app metadata. The `creative-shared-assets` bucket is private, and Storage RLS restricts paths to the authenticated user's UUID folder.

The `lanes_projects` table's database primary key remains a UUID. `local_project_id` stores the stable LANES IndexedDB project id and is unique per user. This allows the same local project to map to one cloud snapshot across devices.

`revision` is an optimistic concurrency token. Updates read the current revision, compare it with the last revision observed by the client, then update with a revision predicate and increment. A stale client receives a conflict instead of silently overwriting a newer cloud snapshot.

The schema changes are recorded in the canonical [ClassicBrandCo/NoteLab](https://github.com/ClassicBrandCo/NoteLab) repository's shared Supabase migration history:
- `20261130154141_lanes_project_local_id.sql`
- `20261130154223_lanes_cloud_revision.sql`
- `20261130155355_create_private_cross_app_asset_library.sql`
- `20261130155515_restrict_shared_asset_metadata_grants.sql`

## Runtime behavior

- Local autosave continues to run independently.
- If signed in, successful local autosaves also attempt to sync the manifest.
- Audio uploads/downloads are explicit user actions with a confirmation showing estimated bytes; they never happen automatically in the background.
- Cloud errors never invalidate a successful local save; the UI reports cloud sync failure separately.
- The Projects dialog can list cloud-only snapshots. Opening one stores its manifest locally and reports missing audio assets; previously uploaded files can be restored using **Download from cloud**.
- The Project bar has an explicit **Sync cloud** action for syncing an unchanged project after signing in.
- If another device has saved a newer revision, LANES blocks the write and asks the user to load the cloud copy or export the local project first.

## Known limitations

- Original audio/media is uploaded only through the explicit **Upload media** action; autosave never uploads large binaries.
- Missing audio can be restored with **Download from cloud**; media is stored in the shared private `creative-shared-assets` bucket and `creative_shared_assets` metadata table.
- Each asset is capped at 150 MB. Storage and bandwidth remain subject to the Supabase project's plan quotas.
- No background cross-device merge.
- No automatic conflict merge.
- Cloud-only snapshots do not contain the original analysis arrays.
- Browser storage remains required to decode and play local audio assets; restored files are downloaded into IndexedDB.
- NoteLab now publishes MIDI exports and provides shared-library browsing/downloads; CAM Studio now stores cloud media in the shared library. LANES now has a shared-library browser that imports audio/MIDI into the DAW or downloads other file types. NoteLab can browse/download shared files, and CAM Studio publishes its project media to the library. CAM Studio now has shared-library browsing/downloads; its files still require manual import into a project. Live end-to-end verification remains pending.
- The current cloud sync UI and account flow still require live testing on `https://lanes.uwon.workers.dev`.

## Verification checklist

1. Sign into LANES's Supabase cloud account with the same email/password used by NoteLab or CAM Studio. Note that the main LANES app gate may still require its separate Better Auth/Grok session.
2. Create/import a project and wait for local autosave.
3. Confirm the Project bar reports **Cloud synced**.
4. Open Projects and confirm the saved project is labelled Cloud.
5. Open LANES in a second browser/device with the same account; confirm the cloud-only snapshot appears.
6. Open it and confirm the project structure loads while missing audio assets are listed.
7. Use **Download from cloud** and confirm the audio assets are restored to IndexedDB; manually relink any assets that were never uploaded.
8. Edit the same project on two devices; save from device A, then attempt save from stale device B. Confirm B receives a conflict and does not overwrite A.
9. Sign out and confirm local projects remain usable and cloud snapshots are not listed.
10. Confirm the `creative-shared-assets` bucket is private and each storage policy restricts the first path segment to `auth.uid()`.
11. Delete a cloud-only project and confirm its stored media objects are removed.

CI success does not substitute for this live-browser verification.
