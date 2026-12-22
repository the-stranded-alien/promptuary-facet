"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { aiAvailable, summarize } from "@/lib/ai";
import { useFacet } from "./FacetProvider";

type Status = { kind: "idle" } | { kind: "working"; percent: number | null } | { kind: "error"; message: string };

/** On-device AI, hidden when the browser doesn't have it or the reader turned it off. */
export function useAi() {
  const { prefs } = useFacet();
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    let live = true;
    if (prefs.ai) void aiAvailable().then((ok) => { if (live) setSupported(ok); });
    return () => { live = false; };
  }, [prefs.ai]);
  useEffect(() => () => abort.current?.abort(), []);

  const run = useCallback(async (text: string, o: { type: "tldr" | "key-points" | "teaser"; length: "short" | "medium" | "long" }): Promise<string | null> => {
    abort.current?.abort();
    const c = new AbortController();
    abort.current = c;
    setStatus({ kind: "working", percent: null });
    try {
      const out = await summarize(text, { ...o, signal: c.signal, onProgress: (p) => { if (!c.signal.aborted) setStatus({ kind: "working", percent: p < 100 ? p : null }); } });
      if (c.signal.aborted) return null;
      setStatus({ kind: "idle" });
      return out;
    } catch {
      if (!c.signal.aborted) setStatus({ kind: "error", message: "Your browser's AI couldn't finish. Try again, or write it yourself." });
      return null;
    }
  }, []);
  const stop = useCallback(() => { abort.current?.abort(); setStatus({ kind: "idle" }); }, []);
  return { ready: prefs.ai && supported, status, run, stop };
}
