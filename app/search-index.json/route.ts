import { getEditions } from "@/lib/content";
import { toDocs } from "@/lib/search";

export const dynamic = "force-static";
/** Fetched the first time someone searches. */
export const GET = () => Response.json(toDocs(getEditions()));
