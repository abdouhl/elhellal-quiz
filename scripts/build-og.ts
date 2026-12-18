// Renders the 1200×630 share images home.png and daily.png per language (dist/og/, and dist/og/<lang>/ for
// languages other than Arabic). Question pages use home.png: one image per question (~15k files) pushed a deploy
// past Cloudflare's 20,000-files-per-version limit. Runs after `astro build`.
// Run: bun scripts/build-og.ts
import { Resvg } from "@resvg/resvg-js";
import { decompress } from "wawoff2";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANGS, t } from "../src/i18n";
import type { Lang } from "../src/i18n";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = (lang: Lang) => path.join(root, "dist/og", lang === "ar" ? "" : lang);
for (const lang of LANGS) mkdirSync(outDir(lang), { recursive: true });

/** Text only the share images use. */
const OG = {
    ar: {
        home: ["اختبار لا ينتهي", "جغرافيا، علوم، تاريخ، أدب، أعلام، مشاهير، ومعالم. كم نقطة تستطيع أن تجمع؟", "أسئلة بالعربية"],
        daily: ["تحدي اليوم", "١٠ أسئلة جديدة كل يوم، نفس الأسئلة للجميع. هل تتفوق على أصدقائك؟", "كل يوم"],
    },
    en: {
        home: ["An endless quiz", "Geography, science, history, books, flags, famous faces and landmarks. How far can you go?", "Trivia"],
        daily: ["Daily challenge", "10 new questions every day, the same for everyone. Can you beat your friends?", "Every day"],
    },
    es: {
        home: ["Un quiz sin fin", "Geografía, ciencia, historia, libros, banderas, personajes famosos y monumentos. ¿Hasta dónde llegarás?", "Cultura general"],
        daily: ["Reto diario", "10 preguntas nuevas cada día, las mismas para todos. ¿Superarás a tus amigos?", "Cada día"],
    },
    fr: {
        home: ["Un quiz sans fin", "Géographie, sciences, histoire, livres, drapeaux, personnalités et monuments. Jusqu'où irez-vous ?", "Culture générale"],
        daily: ["Défi du jour", "10 nouvelles questions chaque jour, les mêmes pour tous. Battrez-vous vos amis ?", "Chaque jour"],
    },
    de: {
        home: ["Ein Quiz ohne Ende", "Geografie, Wissenschaft, Geschichte, Bücher, Flaggen, berühmte Gesichter und Sehenswürdigkeiten. Wie weit kommst du?", "Allgemeinwissen"],
        daily: ["Tagesquiz", "Jeden Tag 10 neue Fragen, für alle dieselben. Schlägst du deine Freunde?", "Jeden Tag"],
    },
    zh: {
        home: ["永无止境的问答", "地理、科学、历史、书籍、国旗、名人和名胜。你能走多远？", "知识问答"],
        daily: ["每日挑战", "每天10道新题，所有人题目相同。你能赢过朋友吗？", "每天"],
    },
    ja: {
        home: ["終わらないクイズ", "地理、科学、歴史、本、国旗、有名人、名所。どこまで続けられる？", "雑学クイズ"],
        daily: ["デイリーチャレンジ", "毎日10問の新しい問題、全員に同じ問題。友だちに勝てるかな？", "毎日"],
    },
    pt: {
        home: ["Um quiz sem fim", "Geografia, ciências, história, livros, bandeiras, rostos famosos e pontos turísticos. Até onde você vai?", "Conhecimentos gerais"],
        daily: ["Desafio do dia", "10 perguntas novas todo dia, as mesmas para todos. Você vence seus amigos?", "Todo dia"],
    },
    ko: {
        home: ["끝없는 퀴즈", "지리, 과학, 역사, 책, 국기, 유명인, 명소. 어디까지 갈 수 있을까요?", "상식"],
        daily: ["오늘의 도전", "매일 새로운 10문제, 모두에게 같은 문제. 친구를 이길 수 있을까요?", "매일"],
    },
    it: {
        home: ["Un quiz senza fine", "Geografia, scienze, storia, libri, bandiere, volti famosi e luoghi celebri. Fin dove arrivi?", "Cultura generale"],
        daily: ["Sfida del giorno", "10 domande nuove ogni giorno, uguali per tutti. Batti i tuoi amici?", "Ogni giorno"],
    },
    ru: {
        home: ["Бесконечная викторина", "География, наука, история, книги, флаги, знаменитости и достопримечательности. Как далеко вы зайдёте?", "Эрудиция"],
        daily: ["Вызов дня", "10 новых вопросов каждый день, одни для всех. Обыграете друзей?", "Каждый день"],
    },
    tr: {
        home: ["Bitmeyen bilgi yarışması", "Coğrafya, bilim, tarih, kitaplar, bayraklar, ünlü yüzler ve ünlü yerler. Ne kadar ileri gidebilirsin?", "Genel kültür"],
        daily: ["Günün meydan okuması", "Her gün herkes için aynı 10 yeni soru. Arkadaşlarını geçebilir misin?", "Her gün"],
    },
    nl: {
        home: ["Eindeloze quiz", "Aardrijkskunde, wetenschap, geschiedenis, boeken, vlaggen, beroemde gezichten en bezienswaardigheden. Hoe ver kom jij?", "Algemene kennis"],
        daily: ["Dagquiz", "Elke dag 10 nieuwe vragen, voor iedereen dezelfde. Versla jij je vrienden?", "Elke dag"],
    },
    pl: {
        home: ["Niekończący się quiz", "Geografia, nauka, historia, książki, flagi, znane twarze i zabytki. Jak daleko zajdziesz?", "Wiedza ogólna"],
        daily: ["Quiz dnia", "Codziennie 10 nowych pytań, takich samych dla wszystkich. Pokonasz znajomych?", "Codziennie"],
    },
} as const satisfies Record<Lang, unknown>;

// The site's ROM font has no Arabic glyphs (browsers fall back to a system font), so images use IBM Plex Sans Arabic.
// resvg needs TTF, and loads fonts from files far faster than from buffers (~0.3ms vs ~600ms per render).
const FAMILY = "IBM Plex Sans Arabic";
const fontDir = path.join(root, "node_modules/.cache/og-fonts");
mkdirSync(fontDir, { recursive: true });
const fonts = {
    "plex-400": "node_modules/@ibm/plex-sans-arabic/fonts/complete/woff2/IBMPlexSansArabic-Regular.woff2",
    "plex-700": "node_modules/@ibm/plex-sans-arabic/fonts/complete/woff2/IBMPlexSansArabic-Bold.woff2",
};
// One at a time: decompress() returns a view into WASM memory that the next call overwrites.
const fontFiles: string[] = [];
for (const [name, woff2] of Object.entries(fonts)) {
    const file = path.join(fontDir, `${name}.ttf`);
    writeFileSync(file, Buffer.from(await decompress(readFileSync(path.join(root, woff2)))));
    fontFiles.push(file);
}
// Plex has no Chinese or Japanese glyphs: use macOS's Hiragino Sans (Japanese) and Hiragino Sans GB (Simplified
// Chinese) where they are installed; resvg falls back to them per glyph, in file order, so each language lists its own first.
const present = (files: string[]) => files.filter((f) => existsSync(f));
const JA_FONTS = present(["W3", "W6"].map((w) => `/System/Library/Fonts/ヒラギノ角ゴシック ${w}.ttc`));
const ZH_FONTS = present(["/System/Library/Fonts/Hiragino Sans GB.ttc"]);
// Plex has no Hangul or Cyrillic either: Apple SD Gothic Neo (Korean) and Helvetica Neue (Russian), same per-glyph fallback.
const KO_FONTS = present(["/System/Library/Fonts/AppleSDGothicNeo.ttc"]);
const CYR_FONTS = present(["/System/Library/Fonts/HelveticaNeue.ttc"]);
const fontsFor = (l: Lang) => ({ fontFiles: [...fontFiles, ...CYR_FONTS, ...(l === "zh" ? [...ZH_FONTS, ...JA_FONTS] : l === "ko" ? [...KO_FONTS, ...JA_FONTS, ...ZH_FONTS] : [...JA_FONTS, ...ZH_FONTS, ...KO_FONTS])], loadSystemFonts: false, defaultFontFamily: familyFor(l) });
// Fallback fonts are picked per glyph at their regular weight: make the font the main family so titles stay bold.
function familyFor(l: Lang) {
    if (l === "ko" && KO_FONTS.length) return "Apple SD Gothic Neo";
    if (l === "ru" && CYR_FONTS.length) return "Helvetica Neue";
    return FAMILY;
}
const fontOptions = () => fontsFor(lang);

const W = 1200;
const H = 630;
const PAD = 64;
const COLORS = { page: "#000", tile: "#1a1a1a", border: "#333", ink: "#f2f2f2", muted: "#9a9a9a", accent: "#FF8C00" };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const widthCache = new Map<string, number>();
function measure(text: string, size: number, weight = 400): number {
    const key = `${lang}|${size}|${weight}|${text}`;
    let w = widthCache.get(key);
    if (w === undefined) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="${size * 2}"><text x="0" y="${size}" font-size="${size}" font-weight="${weight}">${esc(text)}</text></svg>`;
        w = new Resvg(svg, { font: fontOptions() }).getBBox()?.width ?? 0;
        widthCache.set(key, w);
    }
    return w;
}

/** Chinese/Japanese characters, which can break anywhere (closing punctuation stays with the one before it). */
const CJK = "\\u3040-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff\\uff01-\\uff60";
const PIECE = new RegExp(`[${CJK}][、。，．！？；：」』）】”ー・]*|[^${CJK}]+`, "gu");
/** The text's breakable pieces, each with the separator that goes before it. */
const pieces = (text: string): [string, string][] =>
    text.split(/\s+/).flatMap((word) => (word.match(PIECE) ?? [word]).map((p, i): [string, string] => [i === 0 ? " " : "", p]));

/** Greedy word wrap; the last allowed line is cut with "…" if the text doesn't fit. */
function wrap(text: string, size: number, maxWidth: number, maxLines: number, weight = 400): string[] {
    const lines: string[] = [];
    let line = "";
    for (const [sep, word] of pieces(text)) {
        const candidate = line ? `${line}${sep}${word}` : word;
        if (!line || measure(candidate, size, weight) <= maxWidth) line = candidate;
        else {
            // Chinese/Japanese: break after the last sentence end (or a late comma) rather than mid-clause.
            const cut = cjk() ? Math.max(...["。", "！", "？"].map((p) => line.lastIndexOf(p)), ...["、", "，"].map((c) => (line.lastIndexOf(c) > line.length / 2 ? line.lastIndexOf(c) : -1))) : -1;
            const head = cut > 0 && cut < line.length - 1 ? line.slice(0, cut + 1) : line;
            lines.push(head);
            line = line.slice(head.length) + word;
        }
    }
    lines.push(line);
    if (lines.length <= maxLines) return lines;
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.includes(" ") && measure(`${last}…`, size, weight) > maxWidth) last = last.slice(0, last.lastIndexOf(" "));
    // No spaces to cut at (Chinese, Japanese): drop characters instead.
    while (cjk() && last.length > 1 && measure(`${last}…`, size, weight) > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last}…`;
    return kept;
}

/** The language being rendered; a worker renders one language, the parent sets it per poster. */
let lang: Lang = "ar";
const cjk = () => lang === "ja" || lang === "zh";
const rtl = () => t(lang).dir === "rtl";
/** x for the reading side's start (right in Arabic) and end, `inset` in from the edge. */
const startX = (inset: number) => (rtl() ? W - inset : inset);
const endX = (inset: number) => (rtl() ? inset : W - inset);
/** text-anchor that lines text up against the reading side's start / end. */
const startAnchor = () => (rtl() ? "end" : "start");
const endAnchor = () => (rtl() ? "start" : "end");

/**
 * Block of lines whose first baseline is at `y`. In RTL each line starts with an RLM so leading
 * punctuation stays on the right.
 */
function textBlock(lines: string[], x: number, y: number, size: number, lineHeight: number, fill: string, anchor = startAnchor(), weight = 400): string {
    const mark = rtl() ? "\u200F" : "";
    return lines
        .map((l, i) => `<text x="${x}" y="${y + i * lineHeight}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" direction="${t(lang).dir}">${mark}${esc(l)}</text>`)
        .join("");
}

const logo = (x: number, y: number, s: number) => `
    <g transform="translate(${x} ${y}) scale(${s / 32})">
        <defs>
            <linearGradient id="m" x1="4" y1="6" x2="22" y2="26" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#FFB347"/><stop offset="100%" stop-color="#FF8C00"/>
            </linearGradient>
        </defs>
        <path d="M9.5 11.5a6.5 6.5 0 1 1 9.4 5.8c-1.9 1-2.9 2.3-2.9 4.4v.6" fill="none" stroke="url(#m)" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="16" cy="27.4" r="2.6" fill="url(#m)"/>
    </g>`;

function frame(body: string, tag: string): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
        <rect width="${W}" height="${H}" fill="${COLORS.page}"/>
        <rect x="0" y="0" width="${W}" height="6" fill="${COLORS.accent}"/>
        ${logo(rtl() ? W - PAD - 44 : PAD, 34, 44)}
        <text x="${startX(PAD + 56)}" y="68" font-size="30" font-weight="700" fill="${COLORS.ink}" text-anchor="${startAnchor()}" direction="${t(lang).dir}">${esc(t(lang).siteName)}</text>
        <text x="${endX(PAD)}" y="68" font-size="26" fill="${COLORS.muted}" text-anchor="${endAnchor()}" direction="${t(lang).dir}">${esc(tag)}</text>
        ${body}
        <text x="${endX(PAD)}" y="${H - 34}" font-size="24" fill="${COLORS.muted}" text-anchor="${endAnchor()}">quiz.elhellal.com</text>
    </svg>`;
}

function posterSvg(title: string, subtitle: string, tag: string): string {
    const body =
        `<text x="${W / 2}" y="290" font-size="84" font-weight="700" fill="${COLORS.accent}" text-anchor="middle" direction="${t(lang).dir}">${esc(title)}</text>` +
        textBlock(wrap(subtitle, 38, W - 2 * PAD, 2), W / 2, 390, 38, 56, COLORS.ink, "middle");
    return frame(body, tag);
}

const render = (svg: string, name: string) =>
    writeFileSync(path.join(outDir(lang), `${name}.png`), new Resvg(svg, { font: fontOptions(), fitTo: { mode: "width", value: W } }).render().asPng());

const started = Date.now();
for (const l of LANGS) {
    lang = l;
    const [homeTitle, homeText, homeTag] = OG[l].home;
    const [dailyTitle, dailyText, dailyTag] = OG[l].daily;
    render(posterSvg(homeTitle, homeText, homeTag), "home");
    render(posterSvg(dailyTitle, dailyText, dailyTag), "daily");
}
console.log(`og: ${2 * LANGS.length} images in ${((Date.now() - started) / 1000).toFixed(1)}s`);
