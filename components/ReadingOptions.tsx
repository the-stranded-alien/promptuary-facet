"use client";

import { useId, useRef, useState } from "react";
import { TextSize } from "@/icons";
import { FONTS, LEADINGS, MEASURES, SIZES, type FontChoice, type Prefs } from "@/lib/prefs";
import { Segmented, Select } from "./controls";
import { useFacet } from "./FacetProvider";
import { Popover } from "./ui";

/** Text size, line width and line spacing for stories. */
export function ReadingOptions({ font }: { /** Also offer the font, where the full list isn't shown. */ font?: boolean }) {
  const { prefs, setPrefs } = useFacet();
  const row = (label: string, value: string, options: readonly { id: string; label: string }[], onChange: (id: string) => void) => (
    <div className="f-setting" key={label}><div className="t">{label}</div><Segmented label={label} value={value} options={options} onChange={onChange} /></div>
  );
  return (
    <>
      {font && <div className="f-setting"><Select label="Reading font" value={prefs.font} options={FONTS} onChange={(id) => setPrefs({ font: id as FontChoice })} /></div>}
      {row("Text size", prefs.size, SIZES, (size) => setPrefs({ size: size as Prefs["size"] }))}
      {row("Line width", prefs.measure, MEASURES, (measure) => setPrefs({ measure: measure as Prefs["measure"] }))}
      {row("Line spacing", prefs.leading, LEADINGS, (leading) => setPrefs({ leading: leading as Prefs["leading"] }))}
    </>
  );
}

export function ReadingButton() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <>
      <button ref={button} type="button" className="pr-icon-btn" aria-label="Text settings" data-tooltip="Text settings" data-tooltip-align="end" aria-haspopup="dialog" aria-expanded={open} id={id} onClick={() => setOpen(!open)}><TextSize size={18} /></button>
      <Popover open={open} anchor={button} onClose={() => { setOpen(false); button.current?.focus(); }} title="Text settings" dialog>
        <div className="f-reading"><ReadingOptions font /></div>
      </Popover>
    </>
  );
}
