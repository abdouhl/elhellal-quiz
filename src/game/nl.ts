// The Dutch question set.
import data from "../data/nl.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("nl", data as Translation);
