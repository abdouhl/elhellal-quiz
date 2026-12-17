// The Polish question set.
import data from "../data/pl.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("pl", data as Translation);
