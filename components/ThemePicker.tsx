"use client";

import { useId, type CSSProperties } from "react";
import { Calendar, Monitor, Palette as PaletteIcon } from "@/icons";
import { DAY_ENDS, DAY_STARTS, type Prefs } from "@/lib/prefs";
import { cssVars, THEMES, themeOf, type Theme, type ThemeId } from "@/lib/themes";
import { Segmented } from "./controls";
import { useFacet } from "./FacetProvider";
import { StoryArt } from "./StoryArt";

const WHEN = [
  { id: "one", label: "One theme", icon: PaletteIcon },
  { id: "system", label: "Match device", icon: Monitor },
  { id: "time", label: "Time of day", icon: Calendar },
];
const hour = (h: number) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;

/** Choose a theme by looking at it, or one for the day and one for the night. */
export function ThemePicker() {
  const { prefs, setPrefs, theme } = useFacet();
  const id = useId();
  const when = prefs.theme === "system" || prefs.theme === "time" ? prefs.theme : "one";
  return (
    <>
      <div className="f-setting f-setting-top">
        <div>
          <div className="t" id={id}>Theme</div>
          <div className="d">{{ one: "Always the same.", system: "Follows your device's light and dark setting.", time: `Day is from ${hour(DAY_STARTS)} to ${hour(DAY_ENDS)}, on your own clock.` }[when]}</div>
        </div>
        <Segmented labelledBy={id} value={when} options={WHEN} onChange={(v) => setPrefs({ theme: v === "one" ? theme.id : (v as Prefs["theme"]) })} />
      </div>
      {when === "one" ? <Choices label="Themes" hideLabel themes={THEMES} value={theme.id} onPick={(t) => setPrefs({ theme: t.id, [t.dark ? "night" : "day"]: t.id })} /> : (
        <>
          <Choices label={when === "time" ? "By day" : "When your device is light"} themes={THEMES.filter((t) => !t.dark)} value={prefs.day} onPick={(t) => setPrefs({ day: t.id })} />
          <Choices label={when === "time" ? "At night" : "When your device is dark"} themes={THEMES.filter((t) => t.dark)} value={prefs.night} onPick={(t) => setPrefs({ night: t.id })} />
        </>
      )}
    </>
  );
}

function Choices({ label, hideLabel, themes, value, onPick }: { label: string; hideLabel?: boolean; themes: readonly Theme[]; value: ThemeId; onPick: (t: Theme) => void }) {
  const { highContrast } = useFacet();
  const name = useId();
  return (
    <fieldset className="f-themes">
      <legend className={hideLabel ? "sr-only" : undefined}>{label}</legend>
      {themes.map((t) => (
        <label key={t.id}>
          <input type="radio" name={name} value={t.id} checked={value === t.id} onChange={() => onPick(t)} />
          <span className="look" style={cssVars(highContrast ? themeOf(t.id).high : themeOf(t.id).normal) as CSSProperties} aria-hidden="true">
            <span className="aa">Aa</span><StoryArt art="topple" /><i /><i /><b />
          </span>
          <span className="name">{t.label}</span>
          <span className="d">{t.note}</span>
        </label>
      ))}
    </fieldset>
  );
}
