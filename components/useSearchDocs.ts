"use client";

import { useEffect, useState } from "react";
import type { EditionMeta } from "@/lib/schema";
import type { SearchDoc } from "@/lib/search";
import { useFacet } from "./FacetProvider";

/** One fetch per file and visit, shared by everything that asks. A failed one is tried again next time. */
const files = new Map<string, Promise<unknown>>();
function load<T>(path: string): Promise<T> {
  const known = files.get(path);
  if (known) return known as Promise<T>;
  const p = fetch(path).then((r) => (r.ok ? r.json() : Promise.reject(new Error(path))));
  files.set(path, p);
  p.catch(() => files.delete(path));
  return p as Promise<T>;
}

let docsReady: SearchDoc[] | null = null;
/** The search index, fetched the first time it's needed: the newest year first, then the ones before it. null while loading. */
export function useSearchDocs(wanted: boolean): SearchDoc[] | null | "failed" {
  const { years } = useFacet();
  const [docs, setDocs] = useState<SearchDoc[] | null | "failed">(docsReady);
  useEffect(() => {
    if (!wanted || docsReady) return;
    let live = true;
    void (async () => {
      let all: SearchDoc[] = [];
      try {
        for (const y of years) { all = [...all, ...(await load<SearchDoc[]>(`/search/${y}.json`))]; if (live) setDocs(all); }
        docsReady = all;
      } catch { if (live && !all.length) setDocs("failed"); }
    })();
    return () => { live = false; };
  }, [wanted, years]);
  return docs;
}

let editionsReady: EditionMeta[] | null = null;
/** Every edition, newest first. Until `wanted`, and while it loads or offline, only the newest ones. */
export function useEditions(wanted: boolean): EditionMeta[] {
  const { editions } = useFacet();
  const [all, setAll] = useState(editionsReady);
  useEffect(() => {
    if (!wanted || editionsReady) return;
    let live = true;
    load<EditionMeta[]>("/editions.json").then((e) => { editionsReady = e; if (live) setAll(e); }).catch(() => undefined);
    return () => { live = false; };
  }, [wanted]);
  return all ?? editions;
}
