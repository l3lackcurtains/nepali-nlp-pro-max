/**
 * Embedded number-word extraction.
 *
 * Find Nepali number expressions inside arbitrary text and convert them to
 * BigInt values. Handles digit-internal commas (Indian-style grouping like
 * `१,२३,४५६`), decimal scales (`२.५ लाख`), and leading minus signs.
 * Useful for entity extraction, content analysis, news article indexing.
 *
 * @example
 * extractNumbers("मलाई २ लाख ५ हजार रुपैयाँ चाहिन्छ।");
 * // [{ value: 205000n, raw: "२ लाख ५ हजार", start: 5, end: 17 }]
 *
 * extractNumbers("एक करोड पच्चीस लाख");           // 12500000n
 * extractNumbers("२.५ लाख");                       // 250000n
 * extractNumbers("१,२३,४५६ रुपैयाँ");              // 123456n
 * extractNumbers("-५ रुपैयाँ");                    // -5n
 *
 * parseNumberWord("एक हजार दुई सय");              // 1200n
 * parseNumberWord("नेपाल");                         // null
 */

import { DEVANAGARI_DIGITS_RE, NUMBER_WORDS } from "./constants.js";
import { assertString, stripZeroWidthChars } from "./internal.js";
import type { NumberMatch } from "./types.js";

const DEV_TO_ASCII: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};

function asciifyDigits(s: string): string {
  let out = "";
  for (const ch of s) out += DEV_TO_ASCII[ch] ?? ch;
  return out;
}

/**
 * Strip Indian-style grouping commas that sit BETWEEN two digits
 * (`१,२३,४५६` → `१२३४५६`). Leaves "real" comma punctuation alone
 * (`राम, श्याम` → unchanged).
 */
const COMMA_BETWEEN_DIGITS_RE = /(?<=[\d०-९]),(?=[\d०-९])/gu;

function stripGroupingCommas(s: string): string {
  return s.replace(COMMA_BETWEEN_DIGITS_RE, "");
}

/** True if `ch` is an ASCII or Devanagari digit. */
function isDigitChar(ch: string): boolean {
  return /\d/.test(ch) || DEVANAGARI_DIGITS_RE.test(ch);
}

/** Punctuation / symbols that terminate a token. */
const TOKEN_BREAK_RE = /[\p{P}\p{S}]/u;

/** True if `tok` is a digit run (ASCII or Devanagari), with optional decimal. */
function isDigitToken(tok: string): boolean {
  return /^[\d०-९]+(\.[\d०-९]+)?$/u.test(tok);
}

/** True if `tok` contains a decimal separator. */
function hasDecimal(tok: string): boolean {
  return /\./.test(tok);
}

/**
 * Nepali counter / unit nouns.
 *
 * "छ" is both the numeral 6 and the auxiliary verb ("he/she is"). In running
 * text the auxiliary reading is far more common, so a standalone "छ" is only
 * treated as the numeral when a counter (or a scale word) follows it.
 */
const COUNTER_WORDS: ReadonlySet<string> = new Set([
  "वटा", "ओटा", "जना", "फोका", "गोटा", "पटक", "मुठा", "बाँड", "जोडी",
  "रुपैयाँ", "रुपया", "किलो", "प्रतिशत", "ग्राम", "लिटर", "टन", "भार",
  "मिटर", "किमी", "सेन्टीमिटर", "मिलिमिटर",
  "दिन", "रात", "महिना", "वर्ष", "साल", "घण्टा", "मिनेट", "सेकेन्ड",
  "हात", "आँला", "आँख", "कान", "मुटु", "पाँव", "सिर", "मन", "जीवन",
  "थान", "रोटा", "केरा", "कप", "गिलास", "अडा", "गोला", "बोरा", "टुक्रा",
  "फोटो", "तस्बिर", "किताब", "पेपर", "कागज", "खेल", "गाना", "फिल्म",
  "चलाचल", "यात्रा", "सफारी", "कुरा", "स्याउ",
]);

/**
 * True if `word` may legitimately follow the numeral "छ" — a counter noun
 * ("छ वटा") or a scale word ("छ सय" = 600).
 */
function isNumeralFollower(word: string): boolean {
  if (word.length === 0) return false;
  if (COUNTER_WORDS.has(word)) return true;
  const scale = NUMBER_WORDS.get(word);
  return scale !== undefined && scale >= 100n;
}

/** Skip whitespace starting at `i`; return the index of the next non-space. */
function skipWhitespace(s: string, i: number): number {
  let j = i;
  while (j < s.length && /\s/u.test(s[j]!)) j++;
  return j;
}

/**
 * The next word (letters / digits only) after position `i`, or `""` when
 * there is none. Trailing punctuation ("वटा,") is stripped — Devanagari
 * matras are combining marks and must be kept.
 */
function nextWord(s: string, i: number): string {
  const start = skipWhitespace(s, i);
  if (start >= s.length) return "";
  const end = nextTokenEnd(s, start);
  return s.slice(start, end).replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, "");
}

/**
 * Parse a single number-word string into a BigInt. Handles:
 *  - Pure word forms: `"एक हजार"`, `"पच्चीस लाख"`
 *  - ASCII / Devanagari digits mixed with words: `"२ लाख"`, `"5 हजार"`
 *  - Indian-grouped digits: `"१,२३,४५६"` → `123456n`
 *  - Decimal scales: `"२.५ लाख"` → `250000n` (rounded to nearest integer)
 *  - A leading minus sign: `"-५"` → `-5n`
 *
 * Words that are not number words are ignored, so a number phrase embedded
 * in a sentence still parses: `"मलाई २ लाख"` → `200000n`.
 *
 * Returns `null` if no recognised number tokens are present.
 */
export function parseNumberWord(input: string): bigint | null {
  assertString(input, "parseNumberWord");
  const trimmed = input.trim();
  if (trimmed.length === 0) return null;
  const negative = /^[-−]/u.test(trimmed);
  const preprocessed = stripGroupingCommas(trimmed.normalize("NFC"));
  const tokens = preprocessed
    .replace(/[,،।]/gu, " ")
    .replace(/[-−]/gu, " ")
    .split(/\s+/u)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return null;

  const anyDecimal = tokens.some(hasDecimal);
  const value = anyDecimal ? parseFloatPath(tokens) : parseBigIntPath(tokens);
  if (value === null) return null;
  return negative ? -value : value;
}

/**
 * Integer path.
 *
 * `total` holds completed scale groups, `group` the running hundreds group
 * and `last` the unit number that has not been scaled yet. Keeping the
 * pending unit separate is what makes `"एक सय दुई सय"` read as 100 + 200
 * instead of multiplying the whole accumulated value by 100 again.
 */
function parseBigIntPath(tokens: readonly string[]): bigint | null {
  let total = 0n;
  let group = 0n;
  let last = 0n;
  let any = false;

  for (const tok of tokens) {
    if (isDigitToken(tok)) {
      last += BigInt(asciifyDigits(tok));
      any = true;
      continue;
    }
    const val = NUMBER_WORDS.get(tok);
    if (val === undefined) continue; // not a number word — ignore it
    any = true;
    if (val === 100n) {
      group += (last === 0n ? 1n : last) * 100n;
      last = 0n;
    } else if (val >= 1000n) {
      total += (last === 0n ? 1n : last) * val;
      last = 0n;
    } else {
      last += val;
    }
  }
  if (!any) return null;
  return total + group + last;
}

/** Decimal path uses Number arithmetic, rounds to BigInt at the end. */
function parseFloatPath(tokens: readonly string[]): bigint | null {
  let total = 0;
  let group = 0;
  let last = 0;
  let any = false;

  for (const tok of tokens) {
    if (isDigitToken(tok)) {
      last += parseFloat(asciifyDigits(tok));
      any = true;
      continue;
    }
    const val = NUMBER_WORDS.get(tok);
    if (val === undefined) continue; // not a number word — ignore it
    any = true;
    const valNum = Number(val);
    if (valNum === 100) {
      group += (last === 0 ? 1 : last) * 100;
      last = 0;
    } else if (valNum >= 1000) {
      total += (last === 0 ? 1 : last) * valNum;
      last = 0;
    } else {
      last += valNum;
    }
  }
  if (!any) return null;
  const result = total + group + last;
  if (!Number.isFinite(result)) return null;
  return BigInt(Math.round(result));
}

/**
 * Walk through the text and extract every contiguous run of number-words /
 * digit tokens (ASCII or Devanagari, with optional decimal, with optional
 * Indian-style grouping commas) as a `NumberMatch`. Greedy.
 */
export function extractNumbers(text: string): NumberMatch[] {
  assertString(text, "extractNumbers");
  if (text.length === 0) return [];
  const normalized = stripZeroWidthChars(text.normalize("NFC"));

  const matches: NumberMatch[] = [];
  let i = 0;
  while (i < normalized.length) {
    while (i < normalized.length && !startsNumber(normalized, i)) i++;
    if (i >= normalized.length) break;
    const start = i;

    // Collect the greedy run of number tokens first, then parse it once.
    // Re-parsing the accumulated string for every token would make the
    // scan quadratic in the length of the run.
    const tokens: string[] = [];
    const tokenEnds: number[] = [];
    let end = i;
    while (end < normalized.length) {
      const tokEnd = nextTokenEnd(normalized, end);
      const rawTok = normalized.slice(end, tokEnd).trim();
      if (rawTok.length === 0) break;
      const tokStripped = stripGroupingCommas(rawTok);
      const tokAscii = asciifyDigits(tokStripped);
      const isDigit = isDigitToken(tokStripped) || /^\d+(\.\d+)?$/.test(tokAscii);
      const isWord = NUMBER_WORDS.has(rawTok);
      if (!isDigit && !isWord) break;
      // "छ" is the numeral 6 only when a counter / scale word follows it;
      // otherwise it is the auxiliary verb ("ऊ छ").
      if (rawTok === "छ" && !isNumeralFollower(nextWord(normalized, tokEnd))) break;
      tokens.push(tokStripped);
      tokenEnds.push(tokEnd);
      end = skipWhitespace(normalized, tokEnd);
      if (end >= normalized.length) break;
      if (!startsNumber(normalized, end)) break;
    }
    if (tokens.length === 0) {
      i = start + 1;
      continue;
    }
    const anyDecimal = tokens.some(hasDecimal);
    const parsed = anyDecimal
      ? parseFloatPath(tokens)
      : parseBigIntPath(tokens);
    if (parsed === null) {
      i = start + 1;
      continue;
    }
    const lastValidEnd = tokenEnds[tokenEnds.length - 1]!;

    let matchStart = start;
    let value = parsed;
    // A leading minus sign makes the number negative. A minus between two
    // digits is a range ("२०१०-२०२०"), so it is left alone.
    if (matchStart > 0) {
      const prev = normalized[matchStart - 1];
      const before = matchStart > 1 ? normalized[matchStart - 2] : undefined;
      const isMinus = prev === "-" || prev === "−";
      const isRange = before !== undefined && isDigitChar(before);
      if (isMinus && !isRange) {
        value = -value;
        matchStart -= 1;
      }
    }
    matches.push({
      value,
      raw: normalized.slice(matchStart, lastValidEnd).trim(),
      start: matchStart,
      end: lastValidEnd,
    });
    i = lastValidEnd;
  }
  return matches;
}

/** True if position `i` in `s` starts a number-word or a digit run. */
function startsNumber(s: string, i: number): boolean {
  const ch = s[i]!;
  if (isDigitChar(ch)) return true;
  const tokEnd = nextTokenEnd(s, i);
  const tok = s.slice(i, tokEnd).trim();
  return NUMBER_WORDS.has(tok);
}

/**
 * Find the end index (exclusive) of the next token. A token runs until
 * whitespace or punctuation, but a comma BETWEEN two digits and a decimal
 * point between two digits are absorbed (so `१,२३,४५६` and `२.५` are
 * single tokens).
 */
function nextTokenEnd(s: string, start: number): number {
  let j = start;
  while (j < s.length) {
    const ch = s[j]!;
    if (/\s/u.test(ch)) break;
    if (ch === "," || ch === ".") {
      const prev = s[j - 1];
      const next = s[j + 1];
      const between =
        prev !== undefined && next !== undefined &&
        isDigitChar(prev) && isDigitChar(next);
      if (!between) break;
      j++;
      continue;
    }
    if (TOKEN_BREAK_RE.test(ch)) break;
    j++;
  }
  return j;
}
