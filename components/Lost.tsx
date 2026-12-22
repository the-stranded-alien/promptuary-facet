"use client";

import Link from "next/link";
import { StoryArt } from "./StoryArt";

export function Lost() {
  return (
    <div className="f-page">
      <header className="f-page-head f-hero f-face" data-facet="coral"><div className="f-hero-art"><StoryArt art="topple" /></div><h1>This page doesn&apos;t exist</h1><p className="f-lede">The link may be old or mistyped. Every edition is in the archive.</p>
      <div className="f-row"><Link className="f-btn f-btn-primary" href="/archive/">Open the archive</Link><Link className="f-btn f-btn-secondary" href="/">Latest edition</Link></div></header>
    </div>
  );
}
