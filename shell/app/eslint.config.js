/** Carlos Os lints with light's recommended config. */

import recommended from "@lightstart/light/eslint/recommended.js";

export default [{ ignores: ["node_modules/**", "dist/**", ".deployed/**", ".light/**", ".data/**", "public/locks/**", "public/homes/**", "public/apps/**", "public/keyboards/**"] }, recommended];
