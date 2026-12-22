import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy", description: "Promptuary Newsletter has no accounts and no tracking. What you save stays on your device.", alternates: { canonical: "/privacy/" } };
export default function Page() {
  return (
    <div className="f-page">
      <header className="f-page-head"><h1>Privacy</h1><p className="f-lede">The newsletter has no accounts, no analytics and no cookies. What you save stays on your device.</p></header>
      <div className="f-prose">
        <h2>What&apos;s stored in your browser</h2>
        <ul>
          <li>Stories you save, notes you write and which stories you&apos;ve opened.</li>
          <li>Drafts you make in Compose.</li>
          <li>Your theme and other settings.</li>
          <li>A copy of recent editions, so they open offline.</li>
        </ul>
        <p>None of it is sent anywhere. Clearing this site&apos;s data in your browser deletes it, so export a backup from Settings → Storage if you want to keep it.</p>
        <h2>On-device AI</h2>
        <p>The optional AI features use a model built into your browser. The text is processed on your device. You can turn these features off in Settings → Features.</p>
        <h2>What others can see</h2>
        <p>The site is hosted on GitHub Pages, and GitHub may log your IP address when a page loads, as any web host can. Stories link to other websites, which have their own privacy policies.</p>
      </div>
    </div>
  );
}
