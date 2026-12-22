"use client";

import type { ReactNode, Ref } from "react";
import { ALL, hueOf } from "@/lib/facets";
import { useFacet } from "./FacetProvider";
import { FacetPattern } from "./FacetPattern";
import { FacetTabs } from "./FacetTabs";

/**
 * The slim top of an edition or a week: a band in the facet's colour that says which day this is, and the facets as tabs
 * hanging from it. Nothing else goes here, so the first story starts right under it.
 */
export function Masthead({ when, title, end, counts, tools, barRef }: {
  /** The day or the week, large. */ when: ReactNode;
  title: ReactNode; end?: ReactNode;
  counts: Record<string, number | undefined>;
  /** Beside the tabs. */ tools?: ReactNode;
  barRef?: Ref<HTMLDivElement>;
}) {
  const { facet } = useFacet();
  return (
    <>
      <div className="f-mast f-face" data-facet={hueOf(facet.id)}>
        <div ref={barRef} className="f-bar">{when}{title}<FacetPattern every={facet.id === ALL.id} />{end && <div className="f-bar-end">{end}</div>}</div>
      </div>
      <div className="f-tabs"><FacetTabs counts={counts} />{tools}</div>
    </>
  );
}
