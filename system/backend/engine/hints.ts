/**
 * @file The identities a controlled frame can present, as plain user agents and client hints.
 */

/**
 * Client hints for Chrome on Linux made from a user agent string ("... Chrome/157.0.0.0 ..."), for
 * when the real ones cannot be read: Chromium's plain brands, never the ControlledFrame one.
 * @param userAgent
 */
export const fallbackMetadata = (userAgent: string): Record<string, unknown> => {
  const match = /Chrome\/([0-9]+)\.([0-9.]+)/.exec(userAgent);
  const major = match !== null ? match[1] : "0";
  const full = match !== null ? match[1] + "." + match[2] : "0.0.0.0";
  const arm = /aarch64|arm/i.test(userAgent);
  return {
    brands: [{ brand: "Chromium", version: major }, { brand: "Not_A Brand", version: "24" }],
    fullVersionList: [{ brand: "Chromium", version: full }, { brand: "Not_A Brand", version: "24.0.0.0" }],
    platform: "Linux",
    platformVersion: "",
    architecture: arm ? "arm" : "x86",
    bitness: "64",
    model: "",
    mobile: false,
    wow64: false,
  };
};

/**
 * The mobile Chrome identity a phone's frames present: Android Chrome's reduced user agent and
 * client hints, with the browser's own Chrome version. Sites that serve a desktop layout to Linux
 * Chrome (YouTube is one) then serve their phone layout, which fits a phone's width.
 * @param userAgent the browser's own user agent
 */
export const mobileIdentity = (userAgent: string): { userAgent: string; metadata: Record<string, unknown> } => {
  const match = /Chrome\/([0-9]+)\.([0-9.]+)/.exec(userAgent);
  const major = match !== null ? match[1] : "0";
  const full = match !== null ? match[1] + "." + match[2] : "0.0.0.0";
  return {
    userAgent: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + full + " Mobile Safari/537.36",
    metadata: {
      brands: [{ brand: "Chromium", version: major }, { brand: "Not_A Brand", version: "24" }],
      fullVersionList: [{ brand: "Chromium", version: full }, { brand: "Not_A Brand", version: "24.0.0.0" }],
      platform: "Android",
      platformVersion: "15.0.0",
      architecture: "arm",
      bitness: "64",
      model: "K",
      mobile: true,
      wow64: false,
    },
  };
};
