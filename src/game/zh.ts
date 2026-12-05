// The Chinese (Simplified) question set.
import data from "../data/zh.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("zh", data as Translation);
