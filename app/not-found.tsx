import Link from "next/link";
import { StoryArt } from "@/components/StoryArt";

export default function NotFound() {
  return (
    <div className="f-page">
      <header className="f-page-head"><h1>This page doesn&apos;t exist</h1><p className="f-lede">The link may be old or mistyped. Every edition is in the archive.</p></header>
      <div className="f-lost-art"><StoryArt art="topple" /></div>
      <div className="f-row"><Link className="f-btn f-btn-primary" href="/archive/">Open the archive</Link><Link className="f-btn f-btn-secondary" href="/">Latest edition</Link></div>
    </div>
  );
}
