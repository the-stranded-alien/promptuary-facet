"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Contrast, Cube, ExitFullScreen, FullScreen, Help, Moon, Newspaper, Search, Settings, Sun, TypeIcon } from "@/icons";
import { shortDate } from "@/lib/format";
import { ALL, fromDoc, inFacet } from "@/lib/facets";
import { searchDocs, type SearchDoc } from "@/lib/search";
import { storyPath } from "@/lib/share";
import { TOPICS } from "@/lib/taxonomy";
import { THEMES } from "@/lib/themes";
import { NAV } from "./AppShell";
import { useFacet } from "./FacetProvider";
import { Dialog, Kbd } from "./ui";
import { toggleFullScreen, useFullScreen } from "./useFullScreen";
import { useEditions, useSearchDocs } from "./useSearchDocs";

interface Option { id: string; group: string; title: string; detail?: string; end?: string; icon: React.ReactNode; run: () => void }

export function CommandPalette() {
  const { ui } = useFacet();
  const input = useRef<HTMLInputElement>(null);
  return (
    <Dialog open={ui.palette} onClose={() => ui.setPalette(false)} title="Search the newsletter" bare className="f-palette" initialFocus={input}>
      <Palette input={input} />
    </Dialog>
  );
}

function Palette({ input }: { input: React.RefObject<HTMLInputElement | null> }) {
  const { ui, theme, prefs, highContrast, setHighContrast, setPrefs, facet, facets, setFacet } = useFacet();
  const router = useRouter();
  const full = useFullScreen();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const docs = useSearchDocs(true);
  const editions = useEditions(true);

  const options = useMemo<Option[]>(() => {
    const q = query.trim().toLowerCase();
    const has = (s: string) => !q || s.toLowerCase().includes(q);
    const go = (href: string) => () => router.push(href);
    // The facet being read comes first, then everything else, so nothing is ever unfindable.
    const hits = q && Array.isArray(docs) ? searchDocs(docs, q, 200) : [];
    const [inside, outside] = facet.id === ALL.id ? [hits, []] : [hits.filter((d) => inFacet(fromDoc(d), facet)), hits.filter((d) => !inFacet(fromDoc(d), facet))];
    const story = (group: string, before?: () => void) => (d: SearchDoc): Option => ({ id: `s:${d.id}`, group, title: d.title, detail: d.why, end: shortDate(d.day), icon: <TypeIcon type={d.type} size={16} />, run: () => { before?.(); router.push(storyPath(d.day, d.id, editions[0]?.date)); } });
    return [
      ...inside.slice(0, 20).map(story(facet.id === ALL.id ? "Stories" : `Stories in ${facet.name}`)),
      ...outside.slice(0, 20).map(story("Other stories", () => setFacet(ALL.id))),
      ...editions.filter((e) => has(`${e.title} edition ${e.number} ${e.date} ${shortDate(e.date)}`)).slice(0, 5).map((e) => ({ id: `e:${e.date}`, group: "Editions", title: e.title, end: shortDate(e.date), icon: <Newspaper size={16} />, run: go(`/${e.date}/`) })),
      ...[...NAV, { href: "/week/", label: "This week", icon: Newspaper }].filter((n) => has(n.label)).map((n) => ({ id: n.href, group: "Pages", title: n.label, icon: <n.icon size={16} />, run: go(n.href) })),
      ...TOPICS.filter((t) => has(`${t.label} topic`)).map((t) => ({ id: `t:${t.id}`, group: "Topics", title: t.label, icon: <i className="f-dot" data-facet={t.facet} />, run: go(`/topic/${t.id}/`) })),
      ...facets.filter((f) => f.id !== facet.id && has(`Read ${f.name} view`)).map((f) => ({ id: `f:${f.id}`, group: "Views", title: `Read ${f.name}`, detail: f.about, end: String(facets.indexOf(f) + 1), icon: <Cube size={16} />, run: () => { setFacet(f.id); if (!document.querySelector(".f-facets")) router.push("/"); } })),
      ...[
        // Every theme, once someone looks for one.
        ...THEMES.filter((t) => t.id !== theme.id && (q || t.id === (theme.dark ? prefs.day : prefs.night))).map((t) => ({ id: `theme-${t.id}`, title: `Switch to ${t.label} theme`, end: t.id === (theme.dark ? prefs.day : prefs.night) ? "t" : undefined, icon: t.dark ? <Moon size={16} /> : <Sun size={16} />, run: () => setPrefs({ theme: t.id, [t.dark ? "night" : "day"]: t.id }) })),
        { id: "hc", title: highContrast ? "Turn off high contrast" : "Turn on high contrast", end: "c", icon: <Contrast size={16} />, run: () => setHighContrast(!highContrast) },
        ...(full === "none" ? [] : [{ id: "full", title: full === "on" ? "Exit full screen" : "Full screen", end: "z", icon: full === "on" ? <ExitFullScreen size={16} /> : <FullScreen size={16} />, run: () => void toggleFullScreen() }]),
        { id: "settings", title: "Open settings", end: ",", icon: <Settings size={16} />, run: () => ui.setSettings("appearance") },
        { id: "keys", title: "Help and keyboard shortcuts", end: "?", icon: <Help size={16} />, run: () => ui.setHelp(true) },
      ].filter((a) => has(a.title)).map((a) => ({ ...a, group: "Actions" })),
    ];
  }, [query, docs, editions, theme, prefs.day, prefs.night, highContrast, setHighContrast, setPrefs, ui, router, facet, facets, setFacet, full]);

  const current = Math.min(active, Math.max(0, options.length - 1));
  useEffect(() => { list.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: "nearest" }); }, [current]);
  const choose = (i: number) => { const o = options[i]; if (o) { ui.setPalette(false); o.run(); } };

  return (
    <>
      <div className="f-palette-input">
        <Search size={18} />
        <input ref={input} value={query} role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list" aria-label="Search the newsletter"
          aria-activedescendant={options[current] ? `${listId}-${current}` : undefined} placeholder="Search stories, editions and pages…" autoComplete="off" spellCheck={false}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            const n = Math.max(1, options.length);
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((current + 1) % n); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((current - 1 + n) % n); }
            else if (e.key === "Enter") { e.preventDefault(); choose(current); }
          }} />
        <span className="f-hide-sm"><Kbd>Esc</Kbd></span>
        <button type="button" className="f-btn f-btn-ghost f-only-sm" onClick={() => ui.setPalette(false)}>Cancel</button>
      </div>
      {options.length ? (
        <ul ref={list} id={listId} role="listbox" aria-label="Results" className="f-palette-list">
          {options.map((o, i) => (
            <li key={o.id} role="presentation">
              {o.group !== options[i - 1]?.group && <div className="f-eyebrow f-palette-group" role="presentation">{o.group}</div>}
              <div id={`${listId}-${i}`} data-index={i} role="option" aria-selected={i === current} className="f-opt" onMouseMove={() => { if (i !== current) setActive(i); }} onClick={() => choose(i)}>
                {o.icon}
                <span className="body"><span className="t">{o.title}</span>{o.detail && <span className="d">{o.detail}</span>}</span>
                {o.end && <span className="end">{o.end}</span>}
              </div>
            </li>
          ))}
        </ul>
      ) : <div id={listId} role="listbox" aria-label="Results" className="f-palette-empty"><div role="option" aria-selected="false">{docs === null ? "Loading…" : `Nothing matches “${query}”. Try fewer words.`}</div></div>}
      {docs === "failed" && <p className="f-palette-foot">Story search needs a connection the first time. Editions and pages still work.</p>}
    </>
  );
}
