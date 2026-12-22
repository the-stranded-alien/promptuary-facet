"use client";

import { useSyncExternalStore } from "react";

const subscribe = (l: () => void) => { document.addEventListener("fullscreenchange", l); return () => document.removeEventListener("fullscreenchange", l); };
const look = () => (!document.fullscreenEnabled ? "none" : document.fullscreenElement ? "on" : "off");

/** Whether Facet fills the whole screen. "none" is a browser that doesn't let websites do it, such as Safari on an iPhone. */
export const useFullScreen = () => useSyncExternalStore(subscribe, look, () => "off" as const);

/** Resolves to false when the browser refuses. Only works from a click or a key. */
export async function toggleFullScreen(): Promise<boolean> {
  try {
    await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: "hide" }));
    return true;
  } catch { return false; }
}
