import type { PointerEvent } from 'react';

/** Updates --mx / --my on the hovered element so CSS can draw a soft spotlight. */
export function spotlightMove(e: PointerEvent<HTMLElement>): void {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  el.style.setProperty('--my', `${e.clientY - rect.top}px`);
}
