import { useEffect, useRef, type RefObject } from "react";

interface Drag {
  axis: "x" | "y";
  /** Called with -1 (left or up) or 1 (right or down) once the finger has gone far or fast enough. */
  onDrag: (direction: -1 | 1) => void;
  /** Directions that do something. The others only give a little. */
  can: (direction: -1 | 1) => boolean;
  /** Only drags that start on an element matching this count. */
  from?: string;
  off?: boolean;
}
const START = 10;
const FAR = 72;
const FAST = 0.45;

/**
 * Follows a finger along one axis. It sets `--drag` (px) and `data-drag` on the element while it moves, and
 * `data-armed` when letting go would count; app/globals.css decides what that looks like. Everything a drag does
 * also has a button. Mouse and pen are left alone, so selecting text still works.
 */
export function useDrag(ref: RefObject<HTMLElement | null>, options: Drag) {
  const latest = useRef(options);
  useEffect(() => { latest.current = options; });
  const { off } = options;
  useEffect(() => {
    const el = ref.current;
    if (!el || off) return;
    let start: { x: number; y: number; at: number; id: number } | null = null;
    let moving = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const along = (e: PointerEvent) => (latest.current.axis === "x" ? [e.clientX - start!.x, e.clientY - start!.y] : [e.clientY - start!.y, e.clientX - start!.x]);
    const clean = () => { el.removeAttribute("data-drag"); el.removeAttribute("data-armed"); el.style.removeProperty("--drag"); };
    const rest = () => {
      start = null;
      if (!moving) return;
      moving = false;
      el.dataset.drag = "back";
      el.removeAttribute("data-armed");
      el.style.setProperty("--drag", "0px");
      timer = setTimeout(clean, 240);
    };
    const down = (e: PointerEvent) => {
      const { axis, from } = latest.current;
      const t = e.target as HTMLElement;
      // The screen's edges belong to the phone's own back gesture.
      if (e.pointerType !== "touch" || !e.isPrimary || (axis === "x" && (e.clientX < 24 || e.clientX > innerWidth - 24))) return;
      if ((from && !t.closest(from)) || t.closest("input, textarea, [data-no-drag]")) return;
      start = { x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId };
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const [d, across] = along(e);
      if (!moving) {
        if (Math.abs(across) > START && Math.abs(across) > Math.abs(d)) { start = null; return; }
        if (Math.abs(d) < START || Math.abs(d) < Math.abs(across) * 1.3 || !getSelection()?.isCollapsed) return;
        moving = true;
        clearTimeout(timer);
        el.setPointerCapture(e.pointerId);
      }
      const ok = latest.current.can(d < 0 ? -1 : 1);
      el.dataset.drag = "move";
      el.style.setProperty("--drag", `${Math.round(ok ? d : d / 6)}px`);
      const armed = ok && Math.abs(d) >= FAR;
      if (armed && !el.hasAttribute("data-armed")) navigator.vibrate?.(8);
      el.toggleAttribute("data-armed", armed);
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const [d] = along(e);
      const dir = d < 0 ? -1 : 1;
      const speed = Math.abs(d) / Math.max(1, e.timeStamp - start.at);
      const done = moving && latest.current.can(dir) && (Math.abs(d) >= FAR || (Math.abs(d) > 30 && speed > FAST));
      if (moving) {
        // The finger lifting off a link isn't a tap on it.
        const stop = (c: Event) => { c.preventDefault(); c.stopPropagation(); };
        el.addEventListener("click", stop, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 60);
      }
      rest();
      if (done) latest.current.onDrag(dir);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", rest);
    return () => {
      clearTimeout(timer);
      clean();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", rest);
    };
  }, [ref, off]);
}
