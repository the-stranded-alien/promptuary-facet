"use client";

import { useEffect, useMemo, useRef } from "react";
import { shortDate } from "@/lib/format";
import type { StatRow } from "@/lib/load";
import { TOPICS } from "@/lib/taxonomy";
import { useFacet } from "./FacetProvider";

export interface StatsData {
  editions: { date: string; count: number }[];
  types: [string, number][];
  topics: [string, number][];
  sources: [string, number][];
  ai: StatRow[];
}

export function StatsView({ data }: { data: StatsData }) {
  const { library } = useFacet();
  const total = data.editions.reduce((n, e) => n + e.count, 0);
  const usd = (n: number) => `$${n.toFixed(2)}`;
  return (
    <div className="f-page">
      <header className="f-page-head"><h1>Stats</h1><p className="f-lede">What the newsletter has covered so far, counted from the published editions. There are no visitor numbers, because this site doesn&apos;t track anyone.</p></header>
      <dl className="f-kpis">
        <Kpi facet="violet" label="Editions" value={data.editions.length} />
        <Kpi facet="amber" label="Stories" value={total} />
        <Kpi facet="teal" label="Read by you" value={Object.keys(library.read).length} />
        <Kpi facet="magenta" label="Saved by you" value={Object.keys(library.saved).length} />
      </dl>
      <div className="f-charts">
        <Bars title={leader(data.types, "Story types", (x) => `${x} is the most common type`)} unit="Stories" rows={data.types} />
        <Bars title={leader(data.topics, "Topics", (x) => `${x} is the biggest topic`)} unit="Stories" rows={data.topics} byTopic />
        <Bars title={leader(data.sources, "Sources", (x) => `${x === "Blogs" ? "Blogs are" : `${x} is`} the most common source`)} unit="Stories" rows={data.sources} />
        <Bars title="Stories in each edition" unit="Stories" vertical rows={data.editions.slice(-30).map((e) => [shortDate(e.date), e.count])} />
        {data.ai.length > 0 && <Bars title={`${usd(data.ai.reduce((n, r) => n + r.costUsd, 0))} spent on AI to prepare editions`} unit="US dollars" vertical rows={data.ai.slice(-30).map((r) => [shortDate(r.date), r.costUsd])} />}
        {data.ai.length > 0 && <Bars title="Tokens used each day" unit="Tokens" vertical rows={data.ai.slice(-30).map((r) => [shortDate(r.date), r.inputTokens + r.outputTokens])} />}
      </div>
      <p className="f-muted" style={{ marginTop: 16 }}>From {shortDate(data.editions[0].date)} to {shortDate(data.editions.at(-1)!.date)}. “Read by you” and “Saved by you” are counted on this device.</p>
    </div>
  );
}

/** Names a leader only when there is one; a tie gets a neutral title. */
function leader(rows: [string, number][], tie: string, say: (top: string) => string): string {
  return rows.length === 1 || rows[0][1] > rows[1][1] ? say(rows[0][0]) : tie;
}

function Kpi({ label, value, facet }: { label: string; value: number; facet: string }) {
  const el = useRef<HTMLElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let live = true;
    if (value > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void import("animejs").then(({ animate }) => {
        if (!live) return;
        const s = { n: 0 };
        const a = animate(s, { n: value, duration: 900, ease: "outQuart", onUpdate: () => { if (el.current) el.current.textContent = Math.round(s.n).toLocaleString("en"); } });
        stop = () => a.cancel();
      });
    }
    return () => { live = false; stop?.(); };
  }, [value]);
  return <div className="f-face" data-facet={facet}><dt>{label}</dt><dd ref={el}>{value.toLocaleString("en")}</dd></div>;
}

function Bars({ title, unit, rows, vertical, byTopic }: { title: string; unit: string; rows: [string, number][]; vertical?: boolean; byTopic?: boolean }) {
  const { theme, highContrast } = useFacet();
  const el = useRef<HTMLDivElement>(null);
  const option = useMemo(() => {
    const ordered = vertical ? rows : [...rows].reverse();
    const cat = { type: "category", data: ordered.map((r) => r[0]) };
    const val = { type: "value", minInterval: unit === "US dollars" ? undefined : 1 };
    return {
      grid: { left: 4, right: 20, top: 12, bottom: 4, containLabel: true },
      tooltip: { trigger: "axis", axisPointer: { type: "none" } },
      xAxis: vertical ? cat : val, yAxis: vertical ? val : cat,
      series: [{ name: unit, type: "bar", data: ordered.map((r) => r[1]), itemStyle: { borderRadius: vertical ? [6, 6, 0, 0] : [0, 6, 6, 0] } }],
    };
  }, [rows, unit, vertical]);

  useEffect(() => {
    let live = true;
    let end = () => {};
    void import("@/lib/charts").then(({ echarts, baseOption }) => {
      if (!live || !el.current) return;
      const chart = echarts.init(el.current, theme.dark ? "promptuary-dark" : "promptuary", { renderer: "svg" });
      // One series uses the app's facet colour. Topics use their own, the same as everywhere else.
      const p = highContrast ? theme.high : theme.normal;
      const css = getComputedStyle(document.documentElement);
      const facet = (f: string) => (theme.id === "ink" ? p.accent : f === "amber" ? p.accent : css.getPropertyValue(`--pr-${f}`).trim());
      // High contrast outlines every bar and writes its number on it, so nothing depends on the colour.
      const item = { ...option.series[0].itemStyle, ...(highContrast ? { borderColor: p.text1, borderWidth: 1.5 } : {}) };
      const label = { show: highContrast, position: vertical ? "top" : "right", color: p.text1, fontWeight: 600 };
      const color = (bar: { name: string }) => facet(TOPICS.find((t) => t.label === bar.name)?.facet ?? "amber");
      const lines = { axisLabel: { color: p.text3 }, splitLine: { lineStyle: { color: p.border } }, axisLine: { lineStyle: { color: p.borderStrong } } };
      const axis = (a: object & { type: string }) => ({ ...a, ...lines, splitLine: { ...lines.splitLine, show: a.type === "value" } });
      chart.setOption({
        ...baseOption(), color: [facet("amber")], ...option, xAxis: axis(option.xAxis), yAxis: axis(option.yAxis),
        tooltip: { ...option.tooltip, backgroundColor: p.surface, borderColor: p.border, textStyle: { color: p.text1 } },
        series: [{ ...option.series[0], label, itemStyle: byTopic ? { ...item, color } : item }],
      });
      const ro = new ResizeObserver(() => chart.resize());
      ro.observe(el.current);
      end = () => { ro.disconnect(); chart.dispose(); };
    });
    return () => { live = false; end(); };
  }, [option, theme, highContrast, byTopic, vertical]);

  return (
    <section className="f-panel">
      <h2>{title}</h2>
      <div ref={el} className="f-chart" role="img" aria-label={`${title}. ${unit}: ${rows.slice(0, 8).map(([k, v]) => `${k} ${v}`).join(", ")}.`} />
      <details>
        <summary>View as table</summary>
        <table className="f-table"><thead><tr><th scope="col">Name</th><th scope="col">{unit}</th></tr></thead><tbody>{rows.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v.toLocaleString("en")}</td></tr>)}</tbody></table>
      </details>
    </section>
  );
}
