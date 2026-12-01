/** Exact-origin allowlist for the NoteLab → LANES postMessage bridge. */
export function isAllowedNoteLabOrigin(
  origin: string,
  allowedOrigins: ReadonlySet<string>,
): boolean {
  return allowedOrigins.has(origin);
}
