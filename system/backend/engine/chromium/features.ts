/**
 * @file Merge the Chromium feature flags a launch is given with the ones carlOS needs.
 */

/**
 * Chromium keeps only the last --enable-features and the last --disable-features it is given: the
 * session's own (the phone's overlay scrollbars) join the shell's instead of replacing them. Answers
 * the two merged flags (disabled is "" when there is none) and the rest.
 */
export const mergeFeatures = (
  base: string[],
  flags: string[],
  disabledBase: string[] = [],
): { features: string; disabled: string; rest: string[] } => {
  const features = [...base];
  const disabled = [...disabledBase];
  const rest: string[] = [];
  for (const flag of flags) {
    const list = flag.startsWith("--enable-features=") ? features : flag.startsWith("--disable-features=") ? disabled : null;
    if (list === null) {
      rest.push(flag);
      continue;
    }
    for (const name of flag.slice(flag.indexOf("=") + 1).split(",")) {
      if (name.length > 0 && !list.includes(name)) list.push(name);
    }
  }
  return {
    features: "--enable-features=" + features.join(","),
    disabled: disabled.length > 0 ? "--disable-features=" + disabled.join(",") : "",
    rest,
  };
};
