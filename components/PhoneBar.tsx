"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, Bookmark, Newspaper, Search } from "@/icons";
import { useFacet } from "./FacetProvider";

/** The main places, within reach of a thumb. Only on phones; wider screens have them in the header. */
export function PhoneBar() {
  const { ui, library } = useFacet();
  const path = usePathname() ?? "/";
  const unread = Object.values(library.saved).filter((s) => s.status === "unread").length;
  const older = path.startsWith("/archive") || path.startsWith("/topic") || /^\/\d/.test(path);
  return (
    <nav className="f-phonebar" aria-label="Main places">
      <Link href="/" aria-current={path === "/" ? "page" : undefined}><Newspaper size={22} />Today</Link>
      <Link href="/archive/" aria-current={path === "/archive/" ? "page" : undefined} data-in={older || undefined}><Archive size={22} />Archive</Link>
      <Link href="/reading-list/" aria-current={path === "/reading-list/" ? "page" : undefined}><Bookmark size={22} />Saved{unread > 0 && <><span className="n" aria-hidden="true">{unread > 99 ? "99+" : unread}</span><span className="sr-only"> {unread} to read</span></>}</Link>
      <button type="button" aria-haspopup="dialog" onClick={() => ui.setPalette(true)}><Search size={22} />Search</button>
    </nav>
  );
}
