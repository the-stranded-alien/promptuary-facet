import { getEditions } from "@/lib/content";
import { llmsTxt } from "@/lib/feeds";

export const dynamic = "force-static";
export const GET = () => new Response(llmsTxt(getEditions()));
