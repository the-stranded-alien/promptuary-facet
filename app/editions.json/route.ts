import { getMetas } from "@/lib/content";

export const dynamic = "force-static";
/** Every edition's date, title and counts. Pages carry only the newest ones, and load this when they need the rest. */
export const GET = () => Response.json(getMetas());
