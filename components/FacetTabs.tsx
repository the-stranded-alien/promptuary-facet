"use client";

import { useEffect, useRef } from "react";
import { CheckCircle, Link as LinkIcon, More, Rss, Settings } from "@/icons";
import { ALL, hueOf } from "@/lib/facets";
import { FacetMark } from "./FacetPattern";
import { useFacet } from "./FacetProvider";
import { Menu, type MenuEntry } from "./ui";

/** Switches between facets. `counts` says how many stories each has here; leave one out while it isn't known. */
export function FacetTabs({ counts }: { counts: Record<string, number | undefined> }) {
  const { facet, facets, setFacet, prefs, setPrefs, toast, ui } = useFacet();
  const row = useRef<HTMLDivElement>(null);
  // Keep the chosen one in view when the row scrolls, without moving the page.
  useEffect(() => {
    const r = row.current;
    const on = r?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (r && on) r.scrollTo({ left: on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2 });
  }, [facet.id]);

  const mine = facet.id.startsWith("my-");
  async function copy() {
    try { await navigator.clipboard.writeText(`${location.origin}/?facet=${facet.id}`); toast({ message: `Link to ${facet.name} copied. It always opens the latest edition.` }); }
    catch { toast({ tone: "error", message: "Your browser blocked copying." }); }
  }
  const items: MenuEntry[] = [
    prefs.facet === facet.id
      ? { label: `Opens in ${facet.name}`, icon: CheckCircle, disabled: true, onSelect: () => undefined }
      : { label: `Always open in ${facet.name}`, icon: CheckCircle, onSelect: () => { const was = prefs.facet; setPrefs({ facet: facet.id }); toast({ message: `The newsletter now opens in ${facet.name} on this device.`, action: { label: "Undo", run: () => setPrefs({ facet: was }) } }); } },
    { label: "Edit or make your own", icon: Settings, onSelect: () => ui.setSettings("facet") },
    { divider: true },
    // One the reader made exists only on this device, so nobody else could open its link or feed.
    ...(mine ? [] : [
      { label: "Copy link", icon: LinkIcon, onSelect: copy },
      { label: "RSS feed", icon: Rss, onSelect: () => window.open(facet.id === ALL.id ? "/rss.xml" : `/rss/${facet.id}.xml`, "_blank", "noopener") },
    ]),
  ];
  return (
    <div className="f-facets">
      <div ref={row} className="row" role="group" aria-label="Views">
        {facets.map((f) => (
          <button key={f.id} type="button" className={f.id === facet.id ? "f-face" : undefined} data-facet={hueOf(f.id)} aria-pressed={f.id === facet.id} data-empty={counts[f.id] === 0 || undefined} onClick={() => setFacet(f.id)}>
            <FacetMark hue={hueOf(f.id)} every={f.id === ALL.id} />{f.name}{counts[f.id] !== undefined && <> <span className="n">{counts[f.id]}</span></>}
          </button>
        ))}
      </div>
      <Menu label={`Options for ${facet.name}`} title="View options" items={mine ? items.filter((i) => !("divider" in i)) : items}><More size={18} /></Menu>
    </div>
  );
}
