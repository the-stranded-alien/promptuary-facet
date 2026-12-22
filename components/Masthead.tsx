import type { ReactNode, Ref } from "react";
import { FacetTabs } from "./FacetTabs";

/**
 * The slim top of an edition or a week, joined to the site's header: one line that says which day this is, and the facets
 * as tabs that open onto the page. Nothing else goes here, so the first story starts right under it.
 */
export function Masthead({ when, title, end, counts, tools, barRef }: {
  /** The day or the week, large. */ when: ReactNode;
  title: ReactNode; end?: ReactNode;
  counts: Record<string, number | undefined>;
  /** Beside the tabs. */ tools?: ReactNode;
  barRef?: Ref<HTMLDivElement>;
}) {
  return (
    <>
      <div className="f-mast f-face" data-facet="ink"><div ref={barRef} className="f-bar">{when}{title}{end && <div className="f-bar-end">{end}</div>}</div></div>
      <div className="f-tabs f-face" data-facet="ink"><FacetTabs counts={counts} />{tools}</div>
    </>
  );
}
