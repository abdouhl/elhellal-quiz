// The Portuguese question set.
import data from "../data/pt.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("pt", data as Translation);
