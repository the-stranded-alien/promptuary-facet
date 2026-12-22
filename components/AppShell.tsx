"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { Archive, Bookmark, Chart, ExitFullScreen, FullScreen, Help, Lock, Menu as MenuIcon, Moon, Newspaper, Rss, Search, Settings, Sun, Write, type Icon } from "@/icons";
import { HUB_URL } from "@/lib/taxonomy";
import { CommandPalette } from "./CommandPalette";
import { StartupPictures } from "./Install";
import { NoteDialog } from "./NoteDialog";
import { Overlays } from "./Overlays";
import { PhoneBar } from "./PhoneBar";
import { SettingsDialog } from "./SettingsDialog";
import { StoryArt } from "./StoryArt";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { Menu, isTyping } from "./ui";
import { useFacet } from "./FacetProvider";
import { toggleFullScreen, useFullScreen } from "./useFullScreen";

export const NAV: { href: string; label: string; icon: Icon }[] = [
  { href: "/", label: "Latest", icon: Newspaper },
  { href: "/archive/", label: "Archive", icon: Archive },
  { href: "/reading-list/", label: "Reading list", icon: Bookmark },
  { href: "/stats/", label: "Stats", icon: Chart },
  { href: "/compose/", label: "Compose", icon: Write },
];

function Header() {
  const { ui, theme, otherTheme, setPrefs, toast } = useFacet();
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const full = useFullScreen() === "on";
  const fullLabel = full ? "Exit full screen" : "Full screen";
  const themeLabel = `Switch to ${otherTheme.label} theme`;
  return (
    <header className="f-header">
      <Link href="/" className="f-lockup" aria-label="Promptuary Facet, latest edition">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser */}
        <img src="/promptuary-mark.svg" alt="" width={26} height={26} />
        <span className="f-lockup-brand">Promptuary</span>{" "}
        <span className="f-lockup-product">Facet</span>
      </Link>
      <nav className="f-nav" aria-label="Main">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={pathname === n.href ? "page" : undefined}>{n.label}</Link>
        ))}
      </nav>
      <div className="f-header-end">
        <button type="button" className="pr-icon-btn f-hide-sm" aria-label="Search" data-tooltip="Search" data-tooltip-align="end" aria-haspopup="dialog" onClick={() => ui.setPalette(true)}><Search size={18} /></button>
        <button type="button" className="pr-icon-btn" aria-label={themeLabel} data-tooltip={themeLabel} data-tooltip-align="end" onClick={() => setPrefs({ theme: otherTheme.id })}>
          {theme.dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button type="button" className="pr-icon-btn f-fullscreen" aria-label={fullLabel} data-tooltip={fullLabel} data-tooltip-align="end" onClick={async () => { if (!(await toggleFullScreen())) toast({ message: "Your browser didn't allow full screen." }); }}>
          {full ? <ExitFullScreen size={18} /> : <FullScreen size={18} />}
        </button>
        <button type="button" className="pr-icon-btn f-hide-sm" aria-label="Keyboard shortcuts" data-tooltip="Keyboard shortcuts" data-tooltip-align="end" aria-haspopup="dialog" onClick={() => ui.setShortcuts(true)}><Help size={18} /></button>
        <button type="button" className="pr-icon-btn" aria-label="Settings" data-tooltip="Settings" data-tooltip-align="end" aria-haspopup="dialog" onClick={() => ui.setSettings("appearance")}><Settings size={18} /></button>
        <span className="f-only-mobile">
          <Menu label="Pages" items={NAV.map((n) => ({ label: n.label, icon: n.icon, onSelect: () => router.push(n.href) }))}><MenuIcon size={18} /></Menu>
        </span>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="f-footer f-face" data-facet="ink"><div className="in">
      <p className="f-wordmark" aria-hidden="true">Facet</p>
      <div className="f-foot-art"><StoryArt art="layers" /></div>
      <p><Lock size={14} /> <span>Your reading list and notes stay on your device.</span></p>
      <nav aria-label="Footer">
        <Link href="/week/">This week</Link>
        <Link href="/about/">About</Link>
        <Link href="/privacy/">Privacy</Link>
        <a href="/rss.xml"><Rss size={14} /> RSS</a>
        <a href={HUB_URL} target="_blank" rel="noopener noreferrer">promptuary.in</a>
      </nav>
    </div></footer>
  );
}

function GlobalKeys() {
  const { ui, highContrast, setHighContrast, otherTheme, setPrefs } = useFacet();
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (ui.palette || !document.querySelector('[aria-modal="true"]')) ui.setPalette(!ui.palette);
        return;
      }
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || document.querySelector('[aria-modal="true"], [role="menu"]')) return;
      if (e.key === "/") { e.preventDefault(); ui.setPalette(true); }
      else if (e.key === "?") { e.preventDefault(); ui.setShortcuts(true); }
      else if (e.key === ",") { e.preventDefault(); ui.setSettings("appearance"); }
      else if (e.key === "c") setHighContrast(!highContrast);
      else if (e.key === "t") setPrefs({ theme: otherTheme.id });
      else if (e.key === "z" && !e.repeat && document.fullscreenEnabled) void toggleFullScreen();
    }
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [ui, highContrast, setHighContrast, otherTheme, setPrefs]);
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="f-skip" href="#main">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
      <PhoneBar />
      <GlobalKeys />
      <CommandPalette />
      <SettingsDialog />
      <ShortcutsDialog />
      <NoteDialog />
      <Overlays />
      <StartupPictures />
    </>
  );
}
