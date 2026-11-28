# Changelog

## [2.1.0](https://github.com/l3lackcurtains/nepali-nlp-pro-max/compare/v2.0.0...v2.1.0) (2026-11-28)


### Features

* add Nepali NLP utilities for text processing ([254f779](https://github.com/l3lackcurtains/nepali-nlp-pro-max/commit/254f779952ddec13a18842856ba7c572dd20a085))
* modernize toolchain and fix correctness issues for 2026-2027 ([fc2266f](https://github.com/l3lackcurtains/nepali-nlp-pro-max/commit/fc2266f7ff0159cf503796643a8a8cf4b591c9a8))

## [2.0.0] - 2026-11-28

> **Major release.** The stopword list changed, the tokenizers split differently, and every public function now throws a `TypeError` on non-string input. Read the *Changed (BREAKING)* list below before upgrading.

### Fixed

- **Numbers at the end of a sentence were invisible.** The token scanner only stopped at
  whitespace or grouping commas, so `extractNumbers("पाँच।")` → `[]`, `extractNumbers("जम्मा १५००।")`
  → `[]`, and `"१५००."` / `"५०%"` → `[]`. The scanner now breaks on Unicode punctuation and
  symbols (keeping only digit-internal `.` and `,`).
- **A leading minus was turned into a separator**, so `-५` parsed as **+5**. Leading `-` / `−`
  is now detected and the value negated.
- **`extractNumbers()` dropped the sign** from the match. The sign is now folded into `raw` and
  `start` moves back one character — but a *range* (`२०१०-२०२०`, minus preceded by a digit) stays
  positive.
- **`parseNumberWord()` aborted on the first unrecognised word**, contradicting its documented
  "Returns `null` if no recognised tokens are present". `parseNumberWord("मलाई २ लाख")` returned
  `null`; it now returns `200000n`. `null` is returned only when *no* number token exists.
- **`सय` multiplied the whole accumulated value**, so `parseNumberWord("एक सय दुई सय")` returned
  **10200** instead of **300**. The parser is restructured into `total` / `group` / `last` so each
  hundreds group is added separately.
- **The auxiliary verb `छ` was read as the numeral 6** — `extractNumbers("ऊ छ")` → `6`, and
  `"ऊ छ र म छ"` produced two fake numbers. A standalone `छ` is now only the numeral 6 when a
  counter or scale word follows (`"छ वटा"` → 6).
- **`extractNumbers()` was O(n²)** — it re-parsed the accumulated prefix for every token. 5 000
  number words took **3.8 s**; 20 000 took **118 s** (a denial-of-service vector on user text).
  Tokens are now collected first and parsed once: 5 000 words → **~10 ms** (~3500× faster).
  Verified equivalent over 20 000 random texts that exclude the documented behaviour changes
  below (auxiliary `छ`, leading minus, sentence punctuation).
- **The word tokenizer did not split on the ASCII hyphen or the ellipsis** — `"नयाँ-पुरानो"` stayed
  one token and `"राम्रो…"` kept the ellipsis. Both are now separators.
- **The tokenizers kept ZWNJ/ZWJ**, so `tokenizeWords("नेपा‌ल")` → `["नेपा‌ल"]` — an invisible
  character that breaks matching against stopwords and stems. Both are now stripped.
- **`isDevanagari()` skipped only punctuation and symbols**, not format/control characters, so
  `isDevanagari("नेपा‌ल")` was **false** (ZWNJ is `Cf`) — the single most common ZWNJ-polluted
  Nepali word was reported as "not Devanagari".
- **`LATIN_BLOCK_RE` matched `×` and `÷`** (the range `À-ɏ` contains U+00D7 and U+00F7), so
  `containsLatin("×")` was `true` and `detectScript("×")` returned `"latin"`. The regex is now
  `/[\p{Script=Latin}]/u` — Latin-script letters only (which also covers the Vietnamese and
  Extended blocks).
- **`STOPWORDS`, `NUMBER_WORDS` and `CASE_MARKERS` were mutable at runtime** despite their
  `Readonly*` types — one consumer's `STOPWORDS.add("x")` corrupted the list for every other
  consumer in the process (`Object.freeze` does not stop `Set.prototype.add`). They are now
  immutable proxies that throw a `TypeError` on mutation.
- **The stopword list contained 4 duplicate literals** (`यसरी`, `त्यसरी`, `को`, `होइन`) despite
  claiming to be de-duplicated. Removed.
- **A stopword token polluted with ZWNJ never matched** — `"म‌लाई"` did not match the stopword
  `"मलाई"`. Lookup now falls back to the ZWNJ/ZWJ-stripped form.
- **`isStopword` / `removeStopwords` rebuilt a 224-entry `Set` on every call** (3× slower than
  needed in hot loops). The default set is now reused at module level; a copy is made only when
  `extra` / `exclude` / `stopwords` are supplied.
- **`options.stopwords` was type-checked with `instanceof Set`**, so any other iterable blew up.
  Any iterable now works.
- **The stemmer picked the first suffix in list order**, so an unsorted custom `suffixes` array
  picked a shorter suffix (`stem("किताबहरूमा", { suffixes: ["मा", "हरूमा"] })` → `"किताबहरू"`). The
  longest matching suffix now always wins, whatever the order.
- **Invalid input was handled inconsistently** — `normalize(null)` threw a raw
  `Cannot read properties of null`, `tokenizeSentences(null)` → `[]`, `stem(null)` → `null`,
  `isStopword(null)` → `false`, `detectScript(null)` → `"none"`. Every public function now throws
  a clear `TypeError` (e.g. `"normalize() expects a string, received null"`).
- Removed dead code: the unused `SENTENCE_BOUNDARY_RE`.
- Two `@example` blocks documented outputs the code did not produce (`extractNumbers` offsets were
  `start: 6, end: 18` but are `5, 17`; `mixedScriptRatio("Hi नमस्ते")` claimed `~0.46` but is
  `0.75`). Examples fixed, and the counting rule is now stated precisely.

### Changed (BREAKING)

- `extractNumbers` now finds numbers followed by punctuation.
- `extractNumbers` / `parseNumberWord` handle negative signs; `raw` includes the `-` and `start`
  shifts by one for negatives.
- `parseNumberWord` ignores non-number words instead of returning `null`.
- `parseNumberWord("एक सय दुई सय")` → `300n` (was `10200n`).
- `extractNumbers` no longer reports the auxiliary `छ` as `6` unless a counter or scale follows.
- `tokenizeWords` splits on `-` and `…`; both tokenizers strip ZWNJ/ZWJ.
- `isDevanagari` ignores format/control characters.
- `×` / `÷` are no longer classified as Latin.
- **`STOPWORDS` lost 15 content adjectives** (`राम्रो`, `राम्रा`, `राम्री`, `नराम्रो`, `नराम्रा`,
  `ठूलो`, `ठूला`, `ठूली`, `सानो`, `साना`, `सानी`, `नयाँ`, `पुरानो`, `पुराना`, `पुरानी`) — these are
  exactly the words a search, classification or sentiment pipeline must keep ("ठूलो भूकम्प",
  "राम्रो खेल"). The list still holds 224 unique entries.
- `STOPWORDS` / `NUMBER_WORDS` / `CASE_MARKERS` are now immutable — mutation throws a `TypeError`.
- Every public function now throws a `TypeError` for non-string / non-array input.
- `isStopword` / `removeStopwords` now match ZWNJ-polluted tokens.
- The stemmer always prefers the longest matching suffix (only observable with custom suffix lists).

### Added

- `src/internal.ts` — private helpers (`assertString`, `assertStringArray`, `immutableSet`,
  `immutableMap`).
- `test/regressions.test.ts` — 38 new tests (28 of them fail against the pre-fix source).

### Post-release review
- CI, release and `prepublishOnly` now run `npm run build` **before** `npm run lint`. `dist/` is gitignored, so publint on a fresh checkout previously failed with seven missing-file errors.

### Tooling

- Toolchain upgraded to the 2026 stack: **tsup 9**, **TypeScript 6**, **Vitest 5**, Node **≥ 22**,
  ES2022 target.
- `exports` map restructured to per-condition types (`import` → `.d.ts`, `require` → `.d.cts`) —
  CommonJS consumers on `moduleResolution: node16` no longer receive ESM type declarations.
- `tsconfig.json`: ES2022 target/lib, `moduleDetection: force`, `verbatimModuleSyntax: true`.
- Added a GitHub Actions CI workflow: typecheck → test → **publint** → build, on Node 22 and 24.
- Added `publint` as a devDependency and a `npm run lint` script — it catches packaging mistakes
  (bad `exports` maps, missing files, wrong `main`/`types`) before they reach a registry.

## [1.0.0]

- Initial release.
