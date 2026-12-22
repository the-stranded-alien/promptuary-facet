"use client";

import { useEffect, useState } from "react";
import type { SearchDoc } from "@/lib/search";

let cache: SearchDoc[] | null = null;
/** The search index, fetched the first time it's needed. null while loading. */
export function useSearchDocs(wanted: boolean): SearchDoc[] | null | "failed" {
  const [docs, setDocs] = useState<SearchDoc[] | null | "failed">(cache);
  useEffect(() => {
    if (!wanted || cache) return;
    let live = true;
    fetch("/search-index.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error()))).then((d: SearchDoc[]) => { cache = d; if (live) setDocs(d); }).catch(() => { if (live) setDocs("failed"); });
    return () => { live = false; };
  }, [wanted]);
  return docs;
}
