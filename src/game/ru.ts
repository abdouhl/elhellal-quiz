// The Russian question set.
import data from "../data/ru.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("ru", data as Translation);
