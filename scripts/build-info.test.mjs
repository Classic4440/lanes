import test from "node:test";
import assert from "node:assert/strict";
import { createBuildInfo } from "./build-info.mjs";

test("captures GitHub release identity", () => {
  const info = createBuildInfo({
    version: "0.2.10",
    env: {
      GITHUB_ACTIONS: "true",
      GITHUB_SHA: "a".repeat(40),
      GITHUB_RUN_NUMBER: "314",
      LANES_RELEASE_CHANNEL: "beta",
    },
    gitSha: "local",
    now: new Date("2026-12-14T08:00:00.000Z"),
  });
  assert.equal(info.appName, "LANES");
  assert.equal(info.version, "0.2.10");
  assert.equal(info.releaseChannel, "beta");
  assert.equal(info.commitSha, "a".repeat(40));
  assert.equal(info.buildNumber, "314");
  assert.equal(info.buildTimestamp, "2026-12-14T08:00:00.000Z");
});

test("uses Cloudflare Workers Builds metadata", () => {
  const info = createBuildInfo({
    version: "0.2.10",
    env: {
      WORKERS_CI: "1",
      WORKERS_CI_COMMIT_SHA: "b".repeat(40),
      WORKERS_CI_BUILD_UUID: "build-uuid-123",
    },
    gitSha: "local",
    now: new Date("2026-12-14T08:01:00.000Z"),
  });
  assert.equal(info.releaseChannel, "beta");
  assert.equal(info.commitSha, "b".repeat(40));
  assert.equal(info.buildNumber, "build-uuid-123");
});

test("marks non-CI builds as local development builds", () => {
  const info = createBuildInfo({
    version: "0.2.10",
    env: {},
    gitSha: null,
    now: new Date("2026-12-14T08:02:00.000Z"),
  });
  assert.equal(info.releaseChannel, "development");
  assert.equal(info.commitSha, "local");
  assert.equal(info.buildNumber, "local");
});
