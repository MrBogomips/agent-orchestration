// What the scenes of the home share: a group of buttons with one pressed, and the moment a drawing comes into view.

export const press = (buttons: readonly HTMLElement[], pressed: HTMLElement): void => {
  for (const button of buttons) button.setAttribute("aria-pressed", String(button === pressed));
};

/** Runs `play` the first time a good part of `element` is in view. */
export function onArrival(element: Element, play: () => void): void {
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    seen.disconnect();
    play();
  }, { threshold: 0.45 });
  seen.observe(element);
}
