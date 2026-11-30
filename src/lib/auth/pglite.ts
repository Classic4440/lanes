import { PGlite } from "@electric-sql/pglite";
import authSchema from "../../../migrations/auth/0001_auth.sql?raw";

type PGliteGlobal = typeof globalThis & {
  __lanesAuthPglite__?: PGlite;
  __lanesAuthPgliteReady__?: Promise<void>;
};

const globalDb = globalThis as PGliteGlobal;

/** Shared embedded database used only by the Better Auth live-preview fallback. */
export function getPglite(): PGlite {
  globalDb.__lanesAuthPglite__ ??= new PGlite();
  return globalDb.__lanesAuthPglite__;
}

/** Apply the checked-in Better Auth schema once per preview process. */
export function ensurePgliteReady(): Promise<void> {
  globalDb.__lanesAuthPgliteReady__ ??= getPglite().exec(authSchema).then(() => undefined);
  return globalDb.__lanesAuthPgliteReady__;
}
