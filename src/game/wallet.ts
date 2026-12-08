// The player's coins, XP and level, kept in this browser, with the same numbers as the iOS app
// (Hellal/Services/Player.swift): a coin and 10 XP (more with a combo) for a right answer, 2 XP for trying,
// 50 coins for every level reached, a free chest a day. Coins buy hints and skips; when there aren't enough,
// a rewarded ad pays for one instead (a few a day).
import { dayKey } from "./engine";

export const START_COINS = 100;
/** Each hint's price; a skip and survival's second chance cost more. */
export const HINT_COST = 20;
export const LETTER_COST = 15;
export const SKIP_COST = 30;
export const CONTINUE_COST = 100;
export const LEVEL_BONUS = 50;
/** Coins for watching an ad from the lobby, and how many such ads a day. */
export const AD_COINS = 25;
export const AD_COINS_PER_DAY = 5;
/** Hints and skips paid for with an ad (when the coins run short), a day. */
export const AD_HINTS_PER_DAY = 20;

const COINS = "quiz.coins";
const XP = "quiz.xp";
const CHEST = "quiz.chest";
const AD_COINS_KEY = "quiz.adCoins";
const AD_HINTS_KEY = "quiz.adHints";

// localStorage can throw (private windows, blocked storage): fall back to memory for this page.
const memory = new Map<string, string>();
function get(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return memory.get(key) ?? null;
    }
}
function set(key: string, value: string) {
    memory.set(key, value);
    try {
        localStorage.setItem(key, value);
    } catch {}
}

export const coins = () => {
    const raw = get(COINS);
    return raw === null ? START_COINS : Math.max(0, Number(raw) || 0);
};
export const xp = () => Math.max(0, Number(get(XP)) || 0);

/** XP needed to go from `level` to the next. */
export const need = (level: number) => 100 + (level - 1) * 25;

export function levelOf(total = xp()): { level: number; into: number; need: number } {
    let level = 1;
    let left = total;
    while (left >= need(level)) {
        left -= need(level);
        level++;
    }
    return { level, into: left, need: need(level) };
}

/** Tells the page's counters (the HUD's coins, the lobby's level) that something changed. */
function changed(gained = 0) {
    dispatchEvent(new CustomEvent("wallet", { detail: { coins: coins(), gained } }));
}

/** Adds XP and coins; returns the levels reached (each worth LEVEL_BONUS coins, already added). */
export function earn(gainedXp: number, gainedCoins: number): number {
    const before = levelOf().level;
    set(XP, String(xp() + gainedXp));
    const reached = levelOf().level - before;
    set(COINS, String(coins() + gainedCoins + reached * LEVEL_BONUS));
    changed(gainedCoins + reached * LEVEL_BONUS);
    return reached;
}

/** One answer, as in the app: 10 XP plus the combo (up to 10) and a coin when right, 2 XP for trying. */
export const answered = (ok: boolean, streak: number) => (ok ? earn(10 + Math.min(streak, 10), 1) : earn(2, 0));

export function add(n: number) {
    set(COINS, String(coins() + n));
    changed(n);
}

export function spend(n: number): boolean {
    if (coins() < n) return false;
    set(COINS, String(coins() - n));
    changed(-n);
    return true;
}

// The daily chest: bigger for a longer daily-challenge streak, so coming back every day pays.
export const chestReady = () => get(CHEST) !== dayKey();

export function openChest(streak: number): number {
    if (!chestReady()) return 0;
    set(CHEST, dayKey());
    const n = 20 + Math.floor(Math.random() * 31) + Math.min(streak, 30) * 2;
    earn(20, n);
    return n;
}

/** Today's count under `key` ("<day>:<n>"), so it starts again at midnight. */
function today(key: string): number {
    const [day, n] = (get(key) ?? "").split(":");
    return day === dayKey() ? Number(n) || 0 : 0;
}
const bump = (key: string) => set(key, `${dayKey()}:${today(key) + 1}`);

export const adCoinsLeft = () => Math.max(0, AD_COINS_PER_DAY - today(AD_COINS_KEY));
export function rewardAdCoins() {
    bump(AD_COINS_KEY);
    add(AD_COINS);
}

export const adHintsLeft = () => Math.max(0, AD_HINTS_PER_DAY - today(AD_HINTS_KEY));
export const useAdHint = () => bump(AD_HINTS_KEY);
