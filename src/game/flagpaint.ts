// Paint the flag: simplified flags drawn as regions to colour in, by picture slug (pictures.json). Only flags
// that read right without their emblems are here. Every flag is 300 wide; its height keeps the flag's ratio.
// A region is one or more shapes painted together (all the stripes of one colour, all the small stars).
// Paths are polygons only ("M x y x y … Z", absolute), so the iOS app (which gets this data in /app/<lang>.json)
// can draw them with a tiny parser; a path with several polygons is filled with the even-odd rule.

/** The paint pots. Near colours (blue/sky, red/maroon/orange, yellow/orange) are never offered as decoys for each other. */
export const PAINTS = {
    red: "#d52b1e",
    white: "#ffffff",
    green: "#078930",
    yellow: "#fcd116",
    black: "#1a1a1a",
    blue: "#0039a6",
    sky: "#6cace4",
    orange: "#ff8200",
    maroon: "#8a1538",
} as const;
export type Paint = keyof typeof PAINTS;
export const NEAR: Partial<Record<Paint, Paint[]>> = {
    blue: ["sky"],
    sky: ["blue"],
    red: ["maroon", "orange"],
    maroon: ["red"],
    orange: ["red", "yellow"],
    yellow: ["orange"],
};

/** A region: its paint, its SVG path, and a stroke width when it is drawn as a line (Morocco's star, India's wheel). */
export type Part = [Paint, string, number?];
export interface FlagArt {
    h: number;
    parts: Part[];
}

const W = 300;
const f = (n: number) => +n.toFixed(1);
const rect = (x: number, y: number, w: number, h: number) => poly(x, y, x + w, y, x + w, y + h, x, y + h);
const poly = (...pts: number[]) => `M${pts.map(f).join(" ")}Z`;
const circle = (cx: number, cy: number, r: number) =>
    poly(...Array.from({ length: 64 }, (_, k) => [cx + r * Math.cos((k * Math.PI) / 32), cy + r * Math.sin((k * Math.PI) / 32)]).flat());
/** A star of `n` points, the first one pointing `rot` degrees clockwise from up. */
function star(cx: number, cy: number, r: number, rot = 0, n = 5, inner = 0.382): string {
    const pts: number[] = [];
    for (let k = 0; k < 2 * n; k++) {
        const a = ((rot + (k * 180) / n) * Math.PI) / 180;
        const rr = k % 2 ? r * inner : r;
        pts.push(cx + rr * Math.sin(a), cy - rr * Math.cos(a));
    }
    return poly(...pts);
}
/**
 * A crescent: the disc at (cx, cy) with the disc of radius r2, moved by (dx, dy), taken out. Traced as a
 * polygon: the outer circle's arc away from the cut, then the cut's arc back (inside the disc).
 */
function crescent(cx: number, cy: number, r: number, dx: number, dy: number, r2: number): string {
    const d = Math.hypot(dx, dy);
    // The cut entirely inside: a disc with a hole (even-odd rule).
    if (d + r2 <= r) return circle(cx, cy, r) + circle(cx + dx, cy + dy, r2);
    const al = Math.atan2(dy, dx);
    const a = (r * r - r2 * r2 + d * d) / (2 * d);
    const hh = Math.sqrt(r * r - a * a);
    const be = Math.atan2(hh, a);
    const ga = Math.atan2(hh, a - d);
    const pts: number[] = [];
    const N = 40;
    for (let k = 0; k <= N; k++) {
        const t = al + be + ((2 * Math.PI - 2 * be) * k) / N;
        pts.push(cx + r * Math.cos(t), cy + r * Math.sin(t));
    }
    for (let k = 1; k < N; k++) {
        const t = al - ga - ((2 * Math.PI - 2 * ga) * k) / N;
        pts.push(cx + dx + r2 * Math.cos(t), cy + dy + r2 * Math.sin(t));
    }
    return poly(...pts);
}
/** A plus-shaped cross: the vertical bar at x (width t), the horizontal one at y (height t), over a w×h box. */
function cross(x: number, y: number, t: number, w = W, h = 0, x0 = 0, y0 = 0): string {
    const [L, T, R, B] = [x0, y0, x0 + w, y0 + h];
    return poly(x, T, x + t, T, x + t, y, R, y, R, y + t, x + t, y + t, x + t, B, x, B, x, y + t, L, y + t, L, y, x, y);
}

/** Stripes of `cols` across (or down, with `vertical`), sized by `weights`; same-coloured stripes make one region. */
function stripes(h: number, cols: Paint[], weights: number[] = cols.map(() => 1), vertical = false): Part[] {
    const total = weights.reduce((a, b) => a + b, 0);
    const byPaint = new Map<Paint, string>();
    let at = 0;
    cols.forEach((c, i) => {
        const size = ((vertical ? W : h) * weights[i]) / total;
        const d = vertical ? rect(at, 0, size, h) : rect(0, at, W, size);
        byPaint.set(c, (byPaint.get(c) ?? "") + d);
        at += size;
    });
    return [...byPaint].map(([c, d]) => [c, d]);
}
const hs = (h: number, cols: Paint[], weights?: number[]): FlagArt => ({ h, parts: stripes(h, cols, weights) });
const vs = (h: number, cols: Paint[], weights?: number[]): FlagArt => ({ h, parts: stripes(h, cols, weights, true) });
const field = (c: Paint, h: number): Part => [c, rect(0, 0, W, h)];
const add = (art: FlagArt, ...parts: Part[]): FlagArt => ({ h: art.h, parts: [...art.parts, ...parts] });

/** A Nordic cross: field, cross (bar width t, vertical bar at x) and an optional inner cross (width t2). */
function nordic(h: number, bg: Paint, c1: Paint, x: number, t: number, c2?: Paint, t2 = 0): FlagArt {
    const y = (h - t) / 2;
    const parts: Part[] = [field(bg, h), [c1, cross(x, y, t, W, h)]];
    if (c2) parts.push([c2, cross(x + (t - t2) / 2, y + (t - t2) / 2, t2, W, h)]);
    return { h, parts };
}

/** Flags of the United States and Liberia style: stripes, a canton, and stars on it. */
function usStars(): string {
    let d = "";
    const [cw, ch] = [120, (158 * 7) / 13];
    for (let row = 0; row < 9; row++) {
        const cols = row % 2 ? 5 : 6;
        for (let k = 0; k < cols; k++) d += star((cw / 12) * (2 * k + 1 + (row % 2)), (ch / 10) * (row + 1), 4.2);
    }
    return d;
}

export const FLAG_ART: Record<string, FlagArt> = {
    // Arab countries
    dz: add(vs(200, ["green", "white"]), ["red", crescent(150, 100, 50, 12.5, 0, 40) + star(172, 100, 24, -90)]),
    tn: { h: 200, parts: [field("red", 200), ["white", circle(150, 100, 50)], ["red", crescent(145, 100, 37.5, 9, 0, 30) + star(158, 100, 22, -90)]] },
    ly: add(hs(150, ["red", "black", "green"], [1, 2, 1]), ["white", crescent(145, 75, 25, 6, 0, 20) + star(167, 75, 11, -90)]),
    mr: {
        h: 200,
        parts: [field("green", 200), ["red", rect(0, 0, W, 30) + rect(0, 170, W, 30)], ["yellow", crescent(150, 100, 55, 0, -14, 41) + star(150, 82, 20)]],
    },
    ma: { h: 200, parts: [field("red", 200), ["green", poly(...[0, 2, 4, 1, 3].flatMap((k) => [150 + 48 * Math.sin((k * 72 * Math.PI) / 180), 104 - 48 * Math.cos((k * 72 * Math.PI) / 180)])), 7]] },
    sd: add(hs(150, ["red", "white", "black"]), ["green", poly(0, 0, 100, 75, 0, 150)]),
    so: { h: 200, parts: [field("sky", 200), ["white", star(150, 104, 52)]] },
    dj: { h: 200, parts: [...stripes(200, ["sky", "green"]), ["white", poly(0, 0, 150, 100, 0, 200)], ["red", star(50, 100, 24)]] },
    ae: { h: 150, parts: [...stripes(150, ["green", "white", "black"]), ["red", rect(0, 0, 75, 150)]] },
    qa: { h: 118, parts: [field("maroon", 118), ["white", serrated(118, 9, 85, 115)]] },
    bh: { h: 180, parts: [field("red", 180), ["white", serrated(180, 5, 75, 112)]] },
    kw: add(hs(150, ["green", "white", "red"]), ["black", poly(0, 0, 75, 50, 75, 100, 0, 150)]),
    ye: hs(200, ["red", "white", "black"]),
    jo: add(hs(150, ["black", "white", "green"]), ["red", poly(0, 0, 150, 75, 0, 150)], ["white", star(52, 75, 14, 0, 7, 0.5)]),
    ps: add(hs(150, ["black", "white", "green"]), ["red", poly(0, 0, 100, 75, 0, 150)]),

    // Africa
    bj: { h: 200, parts: [...stripes(200, ["yellow", "red"]), ["green", rect(0, 0, 120, 200)]] },
    bw: hs(200, ["sky", "white", "black", "white", "sky"], [9, 1, 4, 1, 9]),
    bf: add(hs(200, ["red", "green"]), ["yellow", star(150, 100, 34)]),
    gh: add(hs(200, ["red", "yellow", "green"]), ["black", star(150, 102, 34)]),
    gm: hs(200, ["red", "white", "blue", "white", "green"], [6, 1, 4, 1, 6]),
    gw: { h: 150, parts: [...stripes(150, ["yellow", "green"]), ["red", rect(0, 0, 100, 150)], ["black", star(50, 77, 26)]] },
    gn: vs(200, ["red", "yellow", "green"]),
    ml: vs(200, ["green", "yellow", "red"]),
    ci: vs(200, ["orange", "white", "green"]),
    td: vs(200, ["blue", "yellow", "red"]),
    ng: vs(150, ["green", "white", "green"]),
    cm: add(vs(200, ["green", "red", "yellow"]), ["yellow", star(150, 102, 30)]),
    sn: add(vs(200, ["green", "yellow", "red"]), ["green", star(150, 102, 30)]),
    ga: hs(225, ["green", "yellow", "blue"]),
    sl: hs(200, ["green", "white", "blue"]),
    mg: { h: 200, parts: [...stripes(200, ["red", "green"]), ["white", rect(0, 0, 100, 200)]] },
    mu: hs(200, ["red", "blue", "yellow", "green"]),
    ne: add(hs(257, ["orange", "white", "green"]), ["orange", circle(150, 128.5, 33)]),
    sc: {
        h: 150,
        parts: [
            ["blue", poly(0, 150, 0, 0, 100, 0)],
            ["yellow", poly(0, 150, 100, 0, 200, 0)],
            ["red", poly(0, 150, 200, 0, 300, 0, 300, 50)],
            ["white", poly(0, 150, 300, 50, 300, 100)],
            ["green", poly(0, 150, 300, 100, 300, 150)],
        ],
    },
    tz: {
        h: 200,
        parts: [
            field("yellow", 200),
            ["black", poly(0, 158, 237, 0, 300, 0, 300, 42, 63, 200, 0, 200)],
            ["green", poly(0, 0, 216, 0, 0, 144)],
            ["blue", poly(300, 56, 300, 200, 84, 200)],
        ],
    },
    cd: {
        h: 225,
        parts: [
            field("sky", 225),
            ["yellow", poly(0, 168, 252, 0, 300, 0, 300, 57, 48, 225, 0, 225)],
            ["red", poly(0, 190, 285, 0, 300, 0, 300, 35, 15, 225, 0, 225)],
            ["yellow", star(45, 42, 30)],
        ],
    },
    cg: { h: 200, parts: [field("yellow", 200), ["green", poly(0, 0, 200, 0, 0, 200)], ["red", poly(300, 0, 300, 200, 100, 200)]] },
    tg: {
        h: 185,
        parts: [...stripes(185, ["green", "yellow", "green", "yellow", "green"]), ["red", rect(0, 0, 111, 111)], ["white", star(55.5, 55.5, 35)]],
    },
    st: {
        h: 150,
        parts: [...stripes(150, ["green", "yellow", "green"], [2, 3, 2]), ["red", poly(0, 0, 90, 75, 0, 150)], ["black", star(150, 75, 18) + star(225, 75, 18)]],
    },
    lr: {
        h: 158,
        parts: [
            ...stripes(158, ["red", "white", "red", "white", "red", "white", "red", "white", "red", "white", "red"]),
            ["blue", rect(0, 0, 71.8, 71.8)],
            ["white", star(35.9, 37.5, 22)],
        ],
    },

    // Asia
    jp: { h: 200, parts: [field("white", 200), ["red", circle(150, 100, 60)]] },
    bd: { h: 180, parts: [field("green", 180), ["red", circle(135, 90, 60)]] },
    la: add(hs(200, ["red", "blue", "red"], [1, 2, 1]), ["white", circle(150, 100, 40)]),
    vn: { h: 200, parts: [field("red", 200), ["yellow", star(150, 104, 60)]] },
    th: hs(200, ["red", "white", "blue", "white", "red"], [1, 1, 2, 1, 1]),
    id: hs(200, ["red", "white"]),
    cn: {
        h: 200,
        parts: [field("red", 200), ["yellow", star(50, 50, 30)], ["yellow", star(100, 20, 10, 23) + star(120, 40, 10, 45) + star(120, 70, 10, 0) + star(100, 90, 10, 21)]],
    },
    tr: { h: 200, parts: [field("red", 200), ["white", crescent(100, 100, 50, 12.5, 0, 40) + star(163, 100, 25, -90)]] },
    pk: { h: 200, parts: [field("green", 200), ["white", rect(0, 0, 75, 200)], ["white", crescent(190, 100, 60, 15, -12, 50) + star(212, 78, 20, 30)]] },
    az: add(hs(150, ["sky", "red", "green"]), ["white", crescent(145, 75, 30, 7, 0, 24) + star(170, 75, 12)]),
    am: hs(150, ["red", "blue", "orange"]),
    ge: {
        h: 200,
        parts: [
            field("white", 200),
            ["red", cross(130, 80, 40, W, 200)],
            ["red", [[65, 40], [235, 40], [65, 160], [235, 160]].map(([x, y]) => cross(x - 6, y - 6, 12, 50, 50, x - 25, y - 25)).join("")],
        ],
    },
    in: add(hs(200, ["orange", "white", "green"]), ["blue", circle(150, 100, 26), 5]),
    mv: { h: 200, parts: [field("red", 200), ["green", rect(50, 50, 200, 100)], ["white", crescent(160, 100, 35, 12, 0, 30)]] },
    sg: { h: 200, parts: [...stripes(200, ["red", "white"]), ["white", crescent(55, 50, 32, 12, 0, 30)], ["white", star(85, 30, 8) + star(105, 45, 8) + star(97, 69, 8) + star(73, 69, 8) + star(65, 45, 8)]] },
    mm: add(hs(200, ["yellow", "green", "red"]), ["white", star(150, 112, 74)]),

    // Europe
    de: hs(180, ["black", "red", "yellow"]),
    ru: hs(200, ["white", "blue", "red"]),
    nl: hs(200, ["red", "white", "blue"]),
    lu: hs(180, ["red", "white", "sky"]),
    at: hs(200, ["red", "white", "red"]),
    hu: hs(150, ["red", "white", "green"]),
    bg: hs(180, ["white", "green", "red"]),
    ee: hs(191, ["blue", "black", "white"]),
    lt: hs(180, ["yellow", "green", "red"]),
    lv: hs(150, ["maroon", "white", "maroon"], [2, 1, 2]),
    ua: hs(200, ["blue", "yellow"]),
    pl: hs(188, ["white", "red"]),
    mc: hs(240, ["red", "white"]),
    fr: vs(200, ["blue", "white", "red"]),
    it: vs(200, ["green", "white", "red"]),
    ie: vs(150, ["green", "white", "orange"]),
    be: vs(260, ["black", "yellow", "red"]),
    ro: vs(200, ["blue", "yellow", "red"]),
    cz: { h: 200, parts: [...stripes(200, ["white", "red"]), ["blue", poly(0, 0, 150, 100, 0, 200)]] },
    dk: nordic(227, "red", "white", 97.3, 32.4),
    se: nordic(187.5, "blue", "yellow", 93.75, 37.5),
    fi: nordic(183, "white", "blue", 83.3, 50),
    no: nordic(218, "red", "white", 81.8, 54.5, "blue", 27.3),
    is: nordic(216, "blue", "white", 84, 48, "red", 24),
    ch: { h: 300, parts: [field("red", 300), ["white", cross(121.9, 121.9, 56.25, 187.5, 187.5, 56.25, 56.25)]] },
    gr: {
        h: 200,
        parts: [...stripes(200, ["blue", "white", "blue", "white", "blue", "white", "blue", "white", "blue"]), ["blue", rect(0, 0, 111.1, 111.1)], ["white", cross(44.4, 44.4, 22.2, 111.1, 111.1)]],
    },

    // The Americas
    us: {
        h: 158,
        parts: [...stripes(158, ["red", "white", "red", "white", "red", "white", "red", "white", "red", "white", "red", "white", "red"]), ["blue", rect(0, 0, 120, 85.1)], ["white", usStars()]],
    },
    cl: { h: 200, parts: [...stripes(200, ["white", "red"]), ["blue", rect(0, 0, 100, 100)], ["white", star(50, 52, 24)]] },
    cu: { h: 150, parts: [...stripes(150, ["blue", "white", "blue", "white", "blue"]), ["red", poly(0, 0, 130, 75, 0, 150)], ["white", star(43, 77, 24)]] },
    co: hs(200, ["yellow", "blue", "red"], [2, 1, 1]),
    ar: add(hs(188, ["sky", "white", "sky"]), ["yellow", circle(150, 94, 20)]),
    bs: { h: 150, parts: [...stripes(150, ["sky", "yellow", "sky"]), ["black", poly(0, 0, 130, 75, 0, 150)]] },
    br: {
        h: 210,
        parts: [field("green", 210), ["yellow", poly(25, 105, 150, 22, 275, 105, 150, 188)], ["blue", circle(150, 105, 52)], ["white", brazilBand(), 9]],
    },
    gy: {
        h: 180,
        parts: [field("green", 180), ["white", poly(0, 0, 300, 90, 0, 180)], ["yellow", poly(0, 8, 280, 90, 0, 172)], ["black", poly(0, 0, 150, 90, 0, 180)], ["red", poly(0, 11, 132, 90, 0, 169)]],
    },
    hn: add(hs(150, ["blue", "white", "blue"]), ["blue", [[150, 75], [110, 62], [110, 88], [190, 62], [190, 88]].map(([x, y]) => star(x, y, 8)).join("")]),
    jm: {
        h: 150,
        parts: [
            field("yellow", 150),
            ["green", poly(30, 0, 270, 0, 150, 60) + poly(30, 150, 270, 150, 150, 90)],
            ["black", poly(0, 15, 120, 75, 0, 135) + poly(300, 15, 180, 75, 300, 135)],
        ],
    },
    pa: {
        h: 200,
        parts: [
            ["white", rect(0, 0, 150, 100) + rect(150, 100, 150, 100)],
            ["red", rect(150, 0, 150, 100)],
            ["blue", rect(0, 100, 150, 100)],
            ["blue", star(75, 52, 24)],
            ["red", star(225, 152, 24)],
        ],
    },
    lc: { h: 150, parts: [field("sky", 150), ["white", poly(150, 15, 215, 135, 85, 135)], ["black", poly(150, 30, 202, 135, 98, 135)], ["yellow", poly(150, 75, 215, 135, 85, 135)]] },
    sr: add(hs(200, ["green", "white", "red", "white", "green"], [2, 1, 4, 1, 2]), ["yellow", star(150, 102, 34)]),
    tt: { h: 180, parts: [field("red", 180), ["white", poly(0, 0, 60, 0, 300, 180, 240, 180)], ["black", poly(12, 0, 48, 0, 288, 180, 252, 180)]] },

    // Oceania
    pw: { h: 187.5, parts: [field("sky", 187.5), ["yellow", circle(130, 93.75, 56)]] },
    fm: { h: 158, parts: [field("sky", 158), ["white", star(150, 35, 18) + star(150, 123, 18) + star(95, 79, 18) + star(205, 79, 18)]] },
    nr: { h: 150, parts: [...stripes(150, ["blue", "yellow", "blue"], [11, 1, 11]), ["white", star(75, 108, 20, 0, 12, 0.6)]] },
    to: { h: 150, parts: [field("red", 150), ["white", rect(0, 0, 120, 75)], ["red", cross(48, 25.5, 24, 70, 70, 25, 2.5)]] },
};

/** Bahrain and Qatar: a white band at the hoist ending in `n` points, between `valley` and `peak` across. */
function serrated(h: number, n: number, valley: number, peak: number): string {
    const pts = [0, 0, valley, 0];
    for (let k = 0; k < n; k++) pts.push(peak, (h * (2 * k + 1)) / (2 * n), valley, (h * (k + 1)) / n);
    return poly(...pts, 0, h);
}

/** Brazil's white band: a gentle curve across the blue disc (a quadratic curve, sampled; drawn as a line). */
function brazilBand(): string {
    const pts: number[] = [];
    for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        pts.push((1 - t) ** 2 * 99 + 2 * (1 - t) * t * 150 + t * t * 201, (1 - t) ** 2 * 98 + 2 * (1 - t) * t * 80 + t * t * 113);
    }
    return `M${pts.map(f).join(" ")}`;
}
