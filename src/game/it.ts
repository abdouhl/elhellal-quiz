// The Italian question set.
import data from "../data/it.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("it", data as Translation);
