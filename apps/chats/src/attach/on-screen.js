/**
 * @file Runs once for each element of a view that comes on screen, by what one of its data
 * attributes says: what is not looked at is never asked of WhatsApp.
 */

/**
 * @param {HTMLElement} view
 * @param {string} name the attribute after `data-`
 * @param {(value: string) => void} run
 * @returns {{ look: () => void, stop: () => void }} `look` after each draw
 */
export const onScreen = (view, name, run) => {
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries)
      if (isIntersecting && target instanceof HTMLElement) {
        observer.unobserve(target);
        const value = target.dataset[name];
        if (value !== undefined) run(value);
      }
  });
  return {
    look: () => {
      for (const one of view.querySelectorAll(`[data-${name}]`)) observer.observe(one);
    },
    stop: () => observer.disconnect(),
  };
};
