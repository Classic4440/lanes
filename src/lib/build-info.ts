export interface BuildInfo {
  appName: string;
  version: string;
  releaseChannel: "stable" | "beta" | "development" | string;
  commitSha: string;
  buildNumber: string;
  buildTimestamp: string;
}

declare const __LANES_BUILD_INFO__: BuildInfo;

export const BUILD_INFO: BuildInfo = __LANES_BUILD_INFO__;
