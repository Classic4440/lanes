# Release and build versioning standard

This repository follows the CAM application release standard. Version identity is part of the application, not optional housekeeping.

## Mandatory rule for every build-worthy code push

Before pushing a code change that is intended to build or deploy:

1. Increment the application version in `package.json` using Semantic Versioning (`MAJOR.MINOR.PATCH`) and a prerelease suffix while the app is in beta (for example, `0.1.0-beta.6`). A normal bug fix increments the patch/prerelease sequence; a compatible feature increments the minor version; a breaking change increments the major version. Do not reuse a version for different source builds.
2. Keep the lockfile root package version synchronized with `package.json` whenever a lockfile exists. Use the package manager's lockfile update, not a hand-edited partial dependency tree.
3. Ensure the production build embeds immutable build identity: app name, semantic version, release channel, Git commit SHA, CI run/build number, and UTC build timestamp. Never rely on a manually typed UI version.
4. Add a dated entry to `docs/CHANGELOG.md` (or the repository's established changelog/build ledger) describing the change and its verification state.
5. Run the repository's required typecheck, lint, unit/integration tests, and production build. Add or update regression tests for the changed behaviour.
6. Push the version, lockfile, source, tests, and documentation together in the same release commit/PR. Do not push a code build while leaving its version or release notes behind.
7. Verify the CI run belongs to the exact pushed commit. Verify deployment separately; a successful build, dry run, or skipped deployment is not a live release.
8. After deployment, verify the live app's reported version and commit SHA match the deployed commit. If they do not match, report the deployment as incomplete and investigate caching, service-worker updates, or deployment credentials.

## Runtime and diagnostic identity

Every diagnostics export and About/System Information screen should expose these fields:

- Application name and semantic version
- Release channel (stable, beta, or development)
- Full Git commit SHA (or an explicit `local` marker for local builds)
- CI run/build number (or an explicit `local` marker)
- UTC build timestamp
- Diagnostic/report timestamp

The top-navigation Build information disclosure must capture the identity from the running bundle. Diagnostics exports, when present, must use the same source. They must not infer the version from the date, branch name, user memory, or a manually maintained label. Never include secrets, access tokens, private device IDs, or personal data.

## Release checklist

- [ ] Version incremented and consistent with the lockfile
- [ ] Build identity injected by the build configuration
- [ ] Changelog/build ledger updated
- [ ] Regression tests added or updated
- [ ] Typecheck, lint, tests, and production build passed
- [ ] CI result checked against the exact commit SHA
- [ ] Deployment completed (not skipped) and live version/commit verified
- [ ] Any unverified manual/device tests explicitly marked NOT RUN

## Exceptions

Documentation-only changes that do not alter shipped code or build output may keep the application version unchanged. Dependency, configuration, asset, or build-pipeline changes that affect the shipped artifact require a version increment. Emergency hotfixes still follow the same identity and verification requirements; do not omit metadata to save time.

This standard applies to NoteLab, camOS, CamStudio, camleinad, and lanes. When shared tooling is introduced, it may automate these checks, but automation must fail closed when the version, lockfile, or build identity is missing.
