import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isAllowedNoteLabOrigin } from "./notelab-origin.ts";

describe("isAllowedNoteLabOrigin", () => {
  const allowed = new Set([
    "https://notelab.uwon.workers.dev",
    "http://localhost:5173",
  ]);

  it("accepts explicitly configured production and local origins", () => {
    assert.equal(isAllowedNoteLabOrigin("https://notelab.uwon.workers.dev", allowed), true);
    assert.equal(isAllowedNoteLabOrigin("http://localhost:5173", allowed), true);
  });

  it("rejects unconfigured worker subdomains containing notelab", () => {
    assert.equal(isAllowedNoteLabOrigin("https://notelab-attacker.uwon.workers.dev", allowed), false);
    assert.equal(isAllowedNoteLabOrigin("https://attacker-notelab.uwon.workers.dev", allowed), false);
  });

  it("rejects lookalike and unencrypted origins", () => {
    assert.equal(isAllowedNoteLabOrigin("https://notelab.uwon.workers.dev.evil.example", allowed), false);
    assert.equal(isAllowedNoteLabOrigin("http://notelab.uwon.workers.dev", allowed), false);
  });
});
