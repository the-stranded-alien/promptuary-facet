"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { Archive, Bookmark, Chart, ExitFullScreen, FullScreen, Help, Lock, Menu as MenuIcon, Moon, Newspaper, Rss, Search, Settings, Sun, Write, type Icon } from "@/icons";
import { HUB_URL, SITE_NAME } from "@/lib/taxonomy";
import { CommandPalette } from "./CommandPalette";
import { StartupPictures } from "./Install";
import { HelpDialog } from "./HelpDialog";
import { NoteDialog } from "./NoteDialog";
import { Notices, WhatsNew } from "./Notices";
import { Overlays } from "./Overlays";
import { PhoneBar } from "./PhoneBar";
import { SettingsDialog } from "./SettingsDialog";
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
  const ThemeIcon = theme.dark ? Sun : Moon;
  const switchTheme = () => setPrefs({ theme: otherTheme.id });
  const switchFull = async () => { if (!(await toggleFullScreen())) toast({ message: "Your browser didn’t allow full screen." }); };
  return (
    <header className="f-header">
      <Link href="/" className="f-lockup" aria-label="Promptuary Newsletter, home">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser */}
        <img src="/favicon.svg" alt="" width={28} height={28} />
        <span className="f-lockup-brand">Promptuary</span>{" "}
        <span className="f-lockup-product">Newsletter</span>
      </Link>
      <nav className="f-nav" aria-label="Main">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={pathname === n.href ? "page" : undefined}>{n.label}</Link>
        ))}
      </nav>
      <div className="f-header-end">
        <button type="button" className="pr-icon-btn f-hide-sm" aria-label="Search" data-tooltip="Search" data-tooltip-align="end" aria-haspopup="dialog" onClick={() => ui.setPalette(true)}><Search size={18} /></button>
        <button type="button" className="pr-icon-btn f-fullscreen f-hide-sm" aria-label={fullLabel} data-tooltip={fullLabel} data-tooltip-align="end" onClick={() => void switchFull()}>
          {full ? <ExitFullScreen size={18} /> : <FullScreen size={18} />}
        </button>
        <button type="button" className="pr-icon-btn f-hide-sm" aria-label={themeLabel} data-tooltip={themeLabel} data-tooltip-align="end" onClick={switchTheme}>
          <ThemeIcon size={18} />
        </button>
        <span className="f-only-mobile">
          <Menu label="More" items={[
            ...NAV.map((n) => ({ label: n.label, icon: n.icon, onSelect: () => router.push(n.href) })),
            { divider: true }, { label: themeLabel, icon: ThemeIcon, onSelect: switchTheme },
          ]}><MenuIcon size={18} /></Menu>
        </span>
        <button type="button" className="pr-icon-btn" aria-label="Settings" data-tooltip="Settings" data-tooltip-align="end" aria-haspopup="dialog" onClick={() => ui.setSettings("appearance")}><Settings size={18} /></button>
        <button type="button" className="pr-icon-btn" aria-label="Help" data-tooltip="Help" data-tooltip-align="end" aria-haspopup="dialog" onClick={() => ui.setHelp(true)}><Help size={18} /></button>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="f-footer f-face" data-facet="ink"><div className="in">
      <p className="f-wordmark">{SITE_NAME}</p>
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
      else if (e.key === "?") { e.preventDefault(); ui.setHelp(true); }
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
      <HelpDialog />
      <Notices />
      <WhatsNew />
      <NoteDialog />
      <Overlays />
      <StartupPictures />
    </>
  );
}
