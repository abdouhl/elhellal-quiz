// The Korean question set.
import data from "../data/ko.json";
import { translatedEngine } from "./translated";
import type { Translation } from "./translated";

export const engine = translatedEngine("ko", data as Translation);
