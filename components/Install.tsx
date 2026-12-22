"use client";

import { useId, useSyncExternalStore } from "react";
import { Download } from "@/icons";
import { startupImages } from "@/lib/splash";
import { useFacet } from "./FacetProvider";

/** The browser's own install question, kept by the script in app/layout.tsx until someone asks for it. */
interface InstallEvent extends Event { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> }
declare global { interface Window { facetInstall?: InstallEvent } }
type State = "installed" | "ready" | "ios" | "none";
const events = ["beforeinstallprompt", "appinstalled"];
const subscribe = (l: () => void) => { events.forEach((e) => addEventListener(e, l)); return () => events.forEach((e) => removeEventListener(e, l)); };
function look(): State {
  if (matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "installed";
  if (window.facetInstall) return "ready";
  return /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? "ios" : "none";
}

/** iOS shows a picture while the app opens, if the page names one for its screen when it's added. Only iPhones and iPads need these. */
export function StartupPictures() {
  const state = useSyncExternalStore(subscribe, look, () => "none" as State);
  return state === "ios" ? startupImages.map((s) => <link key={s.url} rel="apple-touch-startup-image" href={s.url} media={s.media} />) : null;
}

export function Install() {
  const { toast } = useFacet();
  const state = useSyncExternalStore(subscribe, look, () => "none" as State);
  const id = useId();
  async function install() {
    const event = window.facetInstall;
    if (!event) return;
    const { outcome } = await event.prompt();
    // The browser allows each question to be asked once.
    delete window.facetInstall;
    dispatchEvent(new Event("appinstalled"));
    if (outcome === "accepted") toast({ message: "The newsletter is on your home screen or in your apps." });
  }
  return (
    <div className="f-setting">
      <div>
        <div className="t" id={id}>Keep the newsletter as an app</div>
        <div className="d">{{
          installed: "You're using it as an app now.",
          ready: "Opens in its own window, and the newest editions work offline.",
          ios: "In Safari, tap Share, then “Add to Home Screen”. The newest editions work offline.",
          none: "Look for “Install” or “Add to home screen” in your browser's menu. The newest editions work offline.",
        }[state]}</div>
      </div>
      {state === "ready" && <button type="button" className="f-btn f-btn-secondary f-btn-sm" aria-describedby={id} onClick={() => void install()}><Download size={14} /> Install</button>}
    </div>
  );
}
