// The Turkish question set.
import data from "../data/tr.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("tr", data as Translation);
