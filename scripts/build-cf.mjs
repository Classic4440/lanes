import { spawnSync } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const result = spawnSync(npm, ["run", "build"], {
  stdio: "inherit",
  env: { ...process.env, WORKERS_CI: "1", NITRO_PRESET: "cloudflare_module" },
});

if (result.error) {
  console.error("Cloudflare build could not start:", result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
