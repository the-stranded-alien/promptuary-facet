import fs from "node:fs";
import { themesCss } from "../lib/themes";

fs.writeFileSync("app/themes.css", themesCss());
