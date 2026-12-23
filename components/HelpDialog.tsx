"use client";

import { useState } from "react";
import { Search } from "@/icons";
import { Dialog, Kbd, useModKey } from "./ui";
import { useFacet, type SettingsTab } from "./FacetProvider";

const TOPICS: { title: string; items: { q: string; a: string; open?: [string, SettingsTab] }[] }[] = [
  { title: "Reading", items: [
    { q: "What is in an edition?", a: "Engineering and AI articles that came out that day, each with the reason to read it. The most important one leads. Stories are chosen and summarised by AI, and nobody reviews them first." },
    { q: "When is there something new?", a: "A new edition starts every night, and today’s gets more stories around midday (India time)." },
    { q: "What are the views?", a: "Different ways to read the same edition, such as Plain English or Long reads. Choose one at the top. You can also make your own and mute words.", open: ["Open Your view", "facet"] },
    { q: "Reading a story", a: "Summary opens a story beside the list, so you keep your place. The headline leads to the original article." },
    { q: "Finding an older story", a: "Search looks through every edition. The date at the top opens a calendar." },
  ] },
  { title: "Saving and printing", items: [
    { q: "Keeping a story for later", a: "Choose Save. It goes to your reading list, where you can add a note, mark it as read or archive it." },
    { q: "Printing or a PDF", a: "Use the printer button above the stories, or the link under them on a phone. You pick the stories and see each page first. Your reading list prints as well." },
    { q: "Getting it in another app", a: "Add the RSS feed to a feed reader. The link is at the bottom of the page, and each built-in view has a feed in its own menu." },
  ] },
  { title: "Storage and backup", items: [
    { q: "Where are my reading list and notes?", a: "In this browser, on this device. They aren’t uploaded, so they don’t appear in other browsers or on your phone by themselves.", open: ["Open Storage", "storage"] },
    { q: "Moving to another device", a: "Back up in Settings → Storage, send yourself the file, and choose Restore on the other device.", open: ["Open Storage", "storage"] },
    { q: "Can I lose them?", a: "Clearing this site’s data in the browser removes them. Choose Keep my data in Settings, and keep a backup.", open: ["Open Storage", "storage"] },
    { q: "Reading offline", a: "The newest editions open without a connection. You can also install the newsletter.", open: ["Open App", "app"] },
  ] },
  { title: "Settings", items: [
    { q: "Themes, text size and fonts", a: "Six themes, five reading fonts, text size, width and spacing are in Settings → Appearance.", open: ["Open Appearance", "appearance"] },
    { q: "Turning off AI features", a: "Summaries on your device are optional. Hide them in Settings → Features.", open: ["Open Features", "features"] },
    { q: "What changed in the last version?", a: "Every version and its changes are listed in Settings.", open: ["Open Versions", "versions"] },
  ] },
];

export function HelpDialog() {
  const { ui } = useFacet();
  const mod = useModKey();
  const [query, setQuery] = useState("");
  const close = () => { ui.setHelp(false); setQuery(""); };
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  const shortcuts: { title: string; items: [string[], string][] }[] = [
    { title: "Anywhere", items: [[[mod, "K"], "Search"], [["/"], "Search"], [[","], "Settings"], [["?"], "Help"], [["T"], "Day or night theme"], [["C"], "High contrast"], [["Z"], "Full screen"], [["Esc"], "Close what’s open"]] },
    { title: "In an edition", items: [[["1", "9"], "Choose a view"], [["J", "K"], "Next or previous story"], [["S"], "Summary beside the list"], [["O"], "Open the original"], [["B"], "Save, or remove"], [["N"], "Add or edit a note"], [["R"], "Read or unread"], [["F"], "Filter and sort"], [["[", "]"], "Older or newer edition"]] },
  ];
  const topics = TOPICS.map((t) => ({ ...t, items: t.items.filter((i) => match(`${t.title} ${i.q} ${i.a}`)) })).filter((t) => t.items.length);
  const groups = shortcuts.map((g) => ({ ...g, items: g.items.filter(([k, what]) => match(`${k.join(" ")} ${what} shortcuts keyboard`)) })).filter((g) => g.items.length);
  return (
    <Dialog open={ui.help} onClose={close} title="Help" className="f-help">
      <div className="f-help-search" role="search">
        <Search size={16} />
        <input type="search" className="f-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search help" aria-label="Search help" />
      </div>
      <div className="f-help-body" tabIndex={0} role="region" aria-label="Answers">
        <div>
          {topics.map((t) => (
            <section key={t.title}>
              <h3 className="f-eyebrow">{t.title}</h3>
              {t.items.map((i) => (
                <div key={i.q} className="f-topic">
                  <h4>{i.q}</h4>
                  <p>{i.a}</p>
                  {i.open && <button type="button" className="f-link" onClick={() => { close(); ui.setSettings(i.open![1]); }}>{i.open[0]}</button>}
                </div>
              ))}
            </section>
          ))}
        </div>
        {groups.length > 0 && (
          <section>
            <h3 className="f-eyebrow">Shortcuts</h3>
            {groups.map((g) => (
              <dl key={g.title} className="f-shortcuts" aria-label={g.title}>
                {g.items.map(([k, what]) => <div key={k.join()}><dt>{what}</dt><dd>{k.map((key) => <Kbd key={key}>{key}</Kbd>)}</dd></div>)}
              </dl>
            ))}
          </section>
        )}
        <p role="status" className="f-muted">{!topics.length && !groups.length && `Nothing in Help matches “${query}”. Try one word.`}</p>
      </div>
    </Dialog>
  );
}
