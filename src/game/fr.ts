// The French question set.
import data from "../data/fr.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("fr", data as Translation);
