---
name: add-language
description: Add a new language to Hellal Quiz end to end — the website quiz.elhellal.com (UI strings, pages under /<lang>/, translated question set, manifest, service worker, share images), the iOS app in ../elhellal-quiz-ios (Lang case, every Strings table, widget, Info.plist strings, bundled content) and the App Store listing text (AppStore/locales/<lang>.json). Spanish, added in commit 3b9e52d, is the template. Use when the user asks to add a quiz language ("add French to the quiz", "Turkish version", "add Japanese to the app").
argument-hint: "<lang code> [language name] [targets: web,ios,store]"
---

# Add a quiz language

Arguments: an ISO 639-1 code (2 letters, lowercase), optionally the language's name, optionally the targets as a comma list (`web`, `ios`, `store`; default all three). Do the targets in that order: the iOS app and the store text depend on the website's strings and data.

- A target that is already done for this code (web: in `LANGS` in `src/i18n.ts`; ios: a `case` in `Lang` in `../elhellal-quiz-ios/Hellal/Engine/Content.swift`; store: `../elhellal-quiz-ios/AppStore/locales/<lang>.json` exists) is skipped. Say so in the report. If all requested targets are done, stop.
- The iOS target needs the web target done first (it reads `src/i18n.ts` and `src/data/<lang>.json`).
- For a right-to-left language (fa, ur, he), set `dir: "rtl"` on the web and `isRTL` in the app, and check the layout at the end.
- Chinese (`zh`): use Simplified Chinese for the site and the app. The store file gets both `zh-Hans` and `zh-Hant` App Store locales (see step 3).

Don't commit, push or deploy, in either repo.

---

## 1. Website (`web`)

Arabic is the default and lives at the root. Every other language lives under `/<lang>/` and plays a translation of the Arabic data. **Run `git show 3b9e52d --stat` and read the diffs of the files below.** That commit is the template. English (`en`) is the best source to translate from, because its strings and data are complete.

### Code

| File | Change |
|---|---|
| `src/i18n.ts` | add the code to the `Lang` type and `LANGS`; write a full `const <lang>: Strings = { … }` (translate `en` key by key; every function and regex has to work for the language: `n`, `qty`, `year`, `quoted`, `listQuestion`, plural forms); add it to `STRINGS` |
| `src/game/<lang>.ts` | copy `src/game/es.ts`, change the import and the code |
| `src/game/engines.ts` | import and register the engine |
| `src/game/client.ts` | add it to `ENGINES` |
| `src/pages/<lang>/` | copy `src/pages/es/` (index, daily, `c/index`, `c/[category]`, `q/[id]`), replacing `"es"` and `engines.es` |
| `src/layouts/Layout.astro` | in the language-suggestion script, add a `COUNTRIES` list for the language (where it's the main language) and fit it into the `want` order |
| `public/sw.js` | add the code to `LANGS` and bump `VERSION` |
| `public/<lang>/manifest.webmanifest` | copy `public/es/manifest.webmanifest`; translate name, short_name, description, shortcuts; set `id`/`start_url`/`scope` to `/<lang>/` and `lang`, `dir` |
| `scripts/build-og.ts` | add the language's share-image strings (the object is `satisfies Record<Lang, …>`, so TypeScript reports a missing entry) |

Grep for any other place that lists languages, so nothing is missed: `grep -rn '"es"' src scripts public --include=*.ts --include=*.astro --include=*.js --include=*.mjs`.

### Data: `src/data/<lang>.json`

Same shape as `src/data/en.json`, translated:

- `pics`: one answer per picture in `src/data/pictures.json` (country names for flags, people's names, landmark names), using the language's standard names. Same length and order as `en.json`'s `pics`.
- `events`: one per event in `src/data/numbers.json` (`events[i][0]`). Same order.
- `metrics`: per metric, `more` / `less` (question pairs), `rank` ("rank these …, largest first"), `unit`, and `items` (country names), same order.
- `bank`: build this with the helper so it stays aligned. Create the file with `"bank": []` plus the three sections above, then fill the bank the same way the `translate-quiz` skill does: `node scripts/quiz-data.mjs untranslated <lang> 100`, translate, `node scripts/quiz-data.mjs translate <lang> <file>`, and repeat. Use `skip` for Arabic-only rows (nearly all `lang` rows). Translate **every** translatable row; the site needs a full set to be worth launching. If a single session can't finish all of them, stop at a clean point and report how many are left. The user can carry on with the `translate-quiz` skill (the admin's Quiz › Languages tab has a button for it).

Write all data through Node (`JSON.parse`/`JSON.stringify`) or the helper script, never with `sed`. The language files are minified, single-line JSON with a trailing newline.

### Verify

```bash
node scripts/quiz-data.mjs check <lang>
bun run build-questions
bun run build          # astro build + share images; it must pass with no type errors
```

Then open `bun run preview` (or check `dist/`) for `/<lang>/`, `/<lang>/daily/`, `/<lang>/c/` and one `/<lang>/q/b0/`. Check the strings, the direction, and that a picture question shows its options.

---

## 2. iOS app (`ios`, in `../elhellal-quiz-ios`)

The app is a SwiftUI port of the web engine. Its question data comes from the website (`/app/<lang>.json`, bundled by `scripts/sync-content.ts`), so only the app's own UI text and language plumbing need adding. Spanish is again the template: every place below has an `es` entry to copy. Translate from the English entry next to it.

| File | Change |
|---|---|
| `Hellal/Engine/Content.swift` | add the case to `enum Lang` (`isRTL`, `locale` if it needs a special identifier) |
| `Hellal/Engine/Strings.swift` | `case .<lang>: <lang>` in `of(_:)` and a full `static let <lang>: Strings` (copy `es`; `langName` is the language's own name; `qty("<locale>")`) |
| `Hellal/Engine/Strings+Game.swift`, `Strings+Extra.swift`, `Strings+More.swift`, `Strings+Pay.swift` | the same pattern in each: the `case` and a translated `static let` |
| `Hellal/Engine/KindStrings.swift` | the `case` in each `switch lang` and the language's strings |
| `Hellal/Engine/Strings+Kinds.swift` | generated, don't edit: run `bun scripts/gen-kind-strings.ts` (it reads `LANGS` and `STRINGS` from the web's `src/i18n.ts`) |
| `Hellal/Services/Progress.swift` | `deviceLang`: a region set for the language (like `spanishRegions`), checked before the English fallback; add `missed.<lang>` and `solved.<lang>` to the iCloud key lists |
| `Shared/WidgetSnapshot.swift` | a `case "<lang>":` in `WidgetText.of` |
| `Hellal/UI/KindViews.swift` | the `articles` set (ignored leading words in typed answers): add the language's articles, if it has any |
| `Hellal/Resources/<lang>.lproj/InfoPlist.strings` | copy `es.lproj`, translate `NSUserTrackingUsageDescription` (keep the display name "Hellal Quiz" unless the language needs a different script) |
| `HellalWidget/<lang>.lproj/InfoPlist.strings` | copy `es.lproj` |
| `project.yml` | add the code to `CFBundleLocalizations` |
| `HellalUITests/ScreenshotTests.swift` | a `test<Language>()` like `testSpanish()` |

Then:

```bash
cd ../elhellal-quiz-ios
bun scripts/sync-content.ts        # writes Hellal/Resources/Content/<lang>.json from the web data
bun scripts/gen-kind-strings.ts
xcodegen generate
xcodebuild -project Hellal.xcodeproj -scheme Hellal -destination 'generic/platform=iOS Simulator' -quiet build
```

The build must pass: every `switch` over `Lang` is exhaustive, so the compiler points at any place still missing the language. Fix them all. Grep for leftovers too: `grep -rn '"es"\|\.es\b' Hellal Shared HellalWidget`.

---

## 3. App Store listing (`store`, `../elhellal-quiz-ios/AppStore/locales/<lang>.json`)

One JSON file per language, read by the admin panel (Quiz › Languages › App Store text), which shows each field with its character count and a copy button for App Store Connect. Copy the shape of `AppStore/locales/en.json`:

```json
{
  "lang": "fr",
  "language": "Français",
  "ascLocales": ["fr-FR", "fr-CA"],
  "name": "…",            // ≤ 30 characters
  "subtitle": "…",        // ≤ 30
  "keywords": "a,b,c",    // ≤ 100, comma-separated, no spaces after commas, no words already in the name or subtitle
  "promo": "…",           // ≤ 170
  "description": "…",     // ≤ 4000
  "whatsNew": "…",        // ≤ 4000, short
  "captions": ["…", …],   // the screenshot captions, same order as en.json, 2–5 words each
  "iap": { "<product id>": { "name": "…", "description": "…" } },   // name ≤ 35, description ≤ 55
  "gameCenter": { "<leaderboard or achievement id>": "…" }           // ≤ 64 each
}
```

- Don't translate word for word: write it like a native app-store copywriter would, and pick keywords people in that market actually search for (trivia, quiz, general knowledge, flags, capitals… in their language). Keep the features exactly the same as the English description: no invented features, no "#1" or "best" claims.
- The description must keep the subscription terms paragraph and the Terms of Use link.
- `iap` and `gameCenter`: the same ids as in `en.json`.
- `ascLocales` uses App Store Connect's locale codes: `fr-FR`+`fr-CA`, `de-DE`, `ja`, `ko`, `pt-BR`+`pt-PT`, `zh-Hans`+`zh-Hant` (write `description` etc. in Simplified Chinese and add a `"variants": { "zh-Hant": { …same fields… } }` object in Traditional), `it`, `ru`, `tr`, `nl-NL`, `es-MX`+`es-ES`, `en-US`, `ar-SA`.
- Check every limit with Node before finishing: `node -e 'const j=require("./AppStore/locales/<lang>.json"); …'`.

---

## 4. Report

List the files changed per repo, the translated / skipped / remaining counts (`node scripts/quiz-data.mjs stats`), and these follow-ups for the user:

- Restart the admin panel: it reads the quiz's languages from `src/i18n.ts`.
- The website: build & deploy from the admin (the daily-set guard runs first).
- The iOS app: ships in the next App Store version. Bump the version in `project.yml`, archive, and in App Store Connect add the localizations listed in `ascLocales` and paste the text from Quiz › Languages › App Store text. In-app purchase and Game Center names are localized in their own App Store Connect pages.
- Store screenshots (`AppStore/screenshots/<lang>/`) come from `ScreenshotTests` (`TEST_RUNNER_SHOTS=<folder> xcodebuild test … -only-testing:HellalUITests/ScreenshotTests/test<Language>`), with captions added by hand.
