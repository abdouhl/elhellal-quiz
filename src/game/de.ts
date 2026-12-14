// The German question set.
import data from "../data/de.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("de", data as Translation);
