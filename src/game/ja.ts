// The Japanese question set.
import data from "../data/ja.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("ja", data as Translation);
