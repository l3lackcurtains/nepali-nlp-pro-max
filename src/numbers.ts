/**
 * Embedded number-word extraction.
 *
 * Find Nepali number expressions inside arbitrary text and convert them to
 * BigInt values. Handles digit-internal commas (Indian-style grouping like
 * `१,२३,४५६`) and decimal scales (`२.५ लाख`). Useful for entity extraction,
 * content analysis, news article indexing.
 *
 * @example
 * extractNumbers("मलाई २ लाख ५ हजार रुपैयाँ चाहिन्छ।");
 * // [{ value: 205000n, raw: "२ लाख ५ हजार", start: 6, end: 18 }]
 *
 * extractNumbers("एक करोड पच्चीस लाख");           // 12500000n
 * extractNumbers("२.५ लाख");                       // 250000n
 * extractNumbers("१,२३,४५६ रुपैयाँ");              // 123456n
 *
 * parseNumberWord("एक हजार दुई सय");              // 1200n
 * parseNumberWord("नेपाल");                         // null
 */

import { DEVANAGARI_DIGITS_RE, NUMBER_WORDS } from "./constants.js";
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

/** True if `tok` is a digit run (ASCII or Devanagari), with optional decimal. */
function isDigitToken(tok: string): boolean {
  return /^[\d०-९]+(\.[\d०-९]+)?$/u.test(tok);
}

/** True if `tok` contains a decimal separator. */
function hasDecimal(tok: string): boolean {
  return /\./.test(tok);
}

/**
 * Parse a single number-word string into a BigInt. Handles:
 *  - Pure word forms: `"एक हजार"`, `"पच्चीस लाख"`
 *  - ASCII / Devanagari digits mixed with words: `"२ लाख"`, `"5 हजार"`
 *  - Indian-grouped digits: `"१,२३,४५६"` → `123456n`
 *  - Decimal scales: `"२.५ लाख"` → `250000n` (rounded to nearest integer)
 *
 * Returns `null` if no recognised tokens are present.
 */
export function parseNumberWord(input: string): bigint | null {
  if (typeof input !== "string" || input.length === 0) return null;
  const preprocessed = stripGroupingCommas(input.normalize("NFC"));
  const tokens = preprocessed
    .replace(/[,،।]/g, " ")
    .replace(/-/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return null;

  const anyDecimal = tokens.some(hasDecimal);
  return anyDecimal ? parseFloatPath(tokens) : parseBigIntPath(tokens);
}

function parseBigIntPath(tokens: readonly string[]): bigint | null {
  let total = 0n;
  let current = 0n;
  let any = false;

  for (const tok of tokens) {
    if (isDigitToken(tok)) {
      current = current + BigInt(asciifyDigits(tok));
      any = true;
      continue;
    }
    const val = NUMBER_WORDS.get(tok);
    if (val === undefined) {
      return any && total + current > 0n ? total + current : null;
    }
    any = true;
    if (val === 100n) {
      current = (current === 0n ? 1n : current) * 100n;
    } else if (val >= 1000n) {
      const factor = current === 0n ? 1n : current;
      total += factor * val;
      current = 0n;
    } else {
      current += val;
    }
  }
  if (!any) return null;
  return total + current;
}

/** Decimal path uses Number arithmetic, rounds to BigInt at the end. */
function parseFloatPath(tokens: readonly string[]): bigint | null {
  let total = 0;
  let current = 0;
  let any = false;

  for (const tok of tokens) {
    if (isDigitToken(tok)) {
      current = current + parseFloat(asciifyDigits(tok));
      any = true;
      continue;
    }
    const val = NUMBER_WORDS.get(tok);
    if (val === undefined) {
      const partial = total + current;
      if (any && partial > 0 && Number.isFinite(partial)) return BigInt(Math.round(partial));
      return null;
    }
    any = true;
    const valNum = Number(val);
    if (valNum === 100) {
      current = (current === 0 ? 1 : current) * 100;
    } else if (valNum >= 1000) {
      const factor = current === 0 ? 1 : current;
      total += factor * valNum;
      current = 0;
    } else {
      current += valNum;
    }
  }
  if (!any) return null;
  const result = total + current;
  if (!Number.isFinite(result)) return null;
  return BigInt(Math.round(result));
}

/**
 * Walk through the text and extract every contiguous run of number-words /
 * digit tokens (ASCII or Devanagari, with optional decimal, with optional
 * Indian-style grouping commas) as a `NumberMatch`. Greedy.
 */
export function extractNumbers(text: string): NumberMatch[] {
  if (typeof text !== "string" || text.length === 0) return [];
  const normalized = text.normalize("NFC");

  const matches: NumberMatch[] = [];
  let i = 0;
  while (i < normalized.length) {
    while (i < normalized.length && !startsNumber(normalized, i)) i++;
    if (i >= normalized.length) break;
    const start = i;

    let end = i;
    let lastValidEnd = -1;
    let lastValue: bigint | null = null;
    let acc = "";
    while (end < normalized.length) {
      const tokEnd = nextTokenEnd(normalized, end);
      const rawTok = normalized.slice(end, tokEnd).trim();
      const tokStripped = stripGroupingCommas(rawTok);
      const tokAscii = asciifyDigits(tokStripped);
      const isDigit = isDigitToken(tokStripped) || /^\d+(\.\d+)?$/.test(tokAscii);
      const isWord = NUMBER_WORDS.has(rawTok);
      if (!isDigit && !isWord) break;
      acc += (acc.length > 0 ? " " : "") + tokStripped;
      const tryParse = parseNumberWord(acc);
      if (tryParse !== null) {
        lastValidEnd = tokEnd;
        lastValue = tryParse;
      }
      end = tokEnd;
      while (end < normalized.length && /\s/u.test(normalized[end]!)) end++;
      if (end >= normalized.length) break;
      if (!startsNumber(normalized, end)) break;
    }
    if (lastValidEnd > 0 && lastValue !== null) {
      matches.push({
        value: lastValue,
        raw: normalized.slice(start, lastValidEnd).trim(),
        start,
        end: lastValidEnd,
      });
      i = lastValidEnd;
    } else {
      i = start + 1;
    }
  }
  return matches;
}

/** True if position `i` in `s` starts a number-word or a digit run. */
function startsNumber(s: string, i: number): boolean {
  const ch = s[i]!;
  if (/\d/.test(ch) || DEVANAGARI_DIGITS_RE.test(ch)) return true;
  const tokEnd = nextTokenEnd(s, i);
  const tok = s.slice(i, tokEnd).trim();
  return NUMBER_WORDS.has(tok);
}

/**
 * Find the end index (exclusive) of the next token. A token runs until
 * whitespace OR a non-token punctuation char, but commas BETWEEN digits are
 * absorbed (so `१,२३,४५६` is a single token).
 */
function nextTokenEnd(s: string, start: number): number {
  let j = start;
  while (j < s.length) {
    const ch = s[j]!;
    if (/\s/u.test(ch)) break;
    if (ch === ",") {
      const prev = s[j - 1];
      const next = s[j + 1];
      const between =
        prev !== undefined && next !== undefined &&
        (/\d/.test(prev) || DEVANAGARI_DIGITS_RE.test(prev)) &&
        (/\d/.test(next) || DEVANAGARI_DIGITS_RE.test(next));
      if (!between) break;
    }
    j++;
  }
  return j;
}
