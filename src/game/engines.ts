// Every language's engine, for build-time pages and the API (client pages load only their own).
import type { Lang } from "../i18n";
import { engine as ar } from "./ar";
import { engine as en } from "./en";
import { engine as es } from "./es";
import { engine as ja } from "./ja";
import { engine as zh } from "./zh";
import { engine as fr } from "./fr";
import { engine as de } from "./de";
import type { Engine } from "./engine";

export const engines: Record<Lang, Engine> = { ar, en, es, ja, zh, fr, de };
