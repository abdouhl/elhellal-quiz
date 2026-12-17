// Every language's engine, for build-time pages and the API (client pages load only their own).
import type { Lang } from "../i18n";
import { engine as ar } from "./ar";
import { engine as en } from "./en";
import { engine as es } from "./es";
import { engine as ja } from "./ja";
import { engine as zh } from "./zh";
import { engine as fr } from "./fr";
import { engine as de } from "./de";
import { engine as pt } from "./pt";
import { engine as ko } from "./ko";
import { engine as it } from "./it";
import { engine as ru } from "./ru";
import { engine as tr } from "./tr";
import { engine as nl } from "./nl";
import { engine as pl } from "./pl";
import type { Engine } from "./engine";

export const engines: Record<Lang, Engine> = { ar, en, es, ja, zh, fr, de, pt, ko, it, ru, tr, nl, pl };
