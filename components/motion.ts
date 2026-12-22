/** Small movements that show what changed. Nothing moves for readers who asked for less motion. */
export function play(el: Element | null | undefined, frames: Keyframe[], ms = 260) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate(frames, { duration: ms, easing: "cubic-bezier(.22, 1, .36, 1)" });
}
/** Content arriving from the side it was called from: 1 for the right (next), -1 for the left. */
export const arrive = (el: Element | null | undefined, from: 1 | -1) => play(el, [{ opacity: 0, transform: `translateX(${from * 28}px)` }, { opacity: 1, transform: "none" }], 320);
/** A bookmark dropping into place. */
export const stamp = (button: Element) => play(button.querySelector(".ip"), [{ transform: "translateY(-5px) scale(1.25)" }, { transform: "translateY(1px) scale(.92)", offset: 0.6 }, { transform: "none" }], 340);

let turning: 1 | -1 | null = null;
/** Called when a reader turns to another day, so the next edition comes in from that side. */
export const turnPage = (from: 1 | -1) => { turning = from; };
export const takeTurn = () => { const t = turning; turning = null; return t; };
