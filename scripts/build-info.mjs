import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

function readGitSha() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

export function createBuildInfo({
  version,
  env = process.env,
  gitSha = null,
  now = new Date(),
}) {
  const commitSha =
    env.GITHUB_SHA ||
    env.WORKERS_CI_COMMIT_SHA ||
    env.CF_PAGES_COMMIT_SHA ||
    gitSha ||
    "local";
  const isCiBuild =
    env.GITHUB_ACTIONS === "true" ||
    Boolean(env.WORKERS_CI_COMMIT_SHA) ||
    Boolean(env.CF_PAGES_COMMIT_SHA);
  return Object.freeze({
    appName: "LANES",
    version,
    releaseChannel: env.LANES_RELEASE_CHANNEL || (isCiBuild ? "beta" : "development"),
    commitSha,
    buildNumber:
      env.GITHUB_RUN_NUMBER ||
      env.WORKERS_CI_BUILD_UUID ||
      env.CF_PAGES_BUILD_ID ||
      "local",
    buildTimestamp: now.toISOString(),
  });
}

export function resolveBuildInfo({ env = process.env } = {}) {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  return createBuildInfo({
    version: pkg.version,
    env,
    gitSha: readGitSha(),
    now: new Date(),
  });
}
