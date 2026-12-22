"use client";

import { Fragment } from "react";
import { Dialog, Kbd, useModKey } from "./ui";
import { useFacet } from "./FacetProvider";

export function ShortcutsDialog() {
  const { ui } = useFacet();
  const mod = useModKey();
  const groups: { title: string; rows: [string, string[]][] }[] = [
    { title: "Everywhere", rows: [["Search", [mod, "K"]], ["Search (when not typing)", ["/"]], ["Settings", [","]], ["Switch between day and night theme", ["T"]], ["High contrast on or off", ["C"]], ["Full screen on or off", ["Z"]], ["Keyboard shortcuts", ["?"]], ["Close a dialog or menu", ["Esc"]]] },
    { title: "In an edition", rows: [["Choose a facet", ["1", "9"]], ["Next or previous story", ["J", "K"]], ["Read the summary beside the list", ["S"]], ["Open the original", ["O"]], ["Save to or remove from reading list", ["B"]], ["Add or edit note", ["N"]], ["Mark as read or unread", ["R"]], ["Filter and sort", ["F"]], ["Older or newer edition", ["[", "]"]]] },
  ];
  return (
    <Dialog open={ui.shortcuts} onClose={() => ui.setShortcuts(false)} title="Keyboard shortcuts" center>
      <div className="f-dialog-body">
        {groups.map((g) => (
          <section key={g.title} style={{ marginBottom: 20 }}>
            <h3 className="f-eyebrow" style={{ margin: "0 0 10px" }}>{g.title}</h3>
            <dl className="f-shortcuts">
              {g.rows.map(([label, keys]) => (
                <Fragment key={label}>
                  <dt>{label}</dt>
                  <dd>{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</dd>
                </Fragment>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
