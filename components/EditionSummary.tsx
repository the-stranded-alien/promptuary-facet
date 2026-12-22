"use client";

import { useState } from "react";
import { Sparkles } from "@/icons";
import type { Edition } from "@/lib/schema";
import { useAi } from "./useAi";

export function EditionSummary({ edition }: { edition: Edition }) {
  const ai = useAi();
  const [text, setText] = useState("");
  if (!ai.ready) return null;
  const working = ai.status.kind === "working";
  async function go() {
    const out = await ai.run(edition.stories.map((s) => `${s.title}. ${s.whyRead} ${s.summary ?? ""}`).join("\n\n"), { type: "tldr", length: "medium" });
    if (out) setText(out);
  }
  return (
    <div className="f-ai" data-facet="violet">
      <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={working ? ai.stop : go}>
        <Sparkles size={14} /> {working ? "Stop" : text ? "Summarise again" : "Summarise this edition"}
      </button>
      <span className="f-muted" role="status">{ai.status.kind === "working" ? (ai.status.percent !== null ? `Downloading the model, ${ai.status.percent}%` : "Summarising on your device…") : ai.status.kind === "error" ? ai.status.message : "Runs on your device"}</span>
      {text && <p>{text}</p>}
    </div>
  );
}
