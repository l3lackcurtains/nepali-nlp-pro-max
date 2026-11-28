/**
 * Devanagari text normalization.
 *
 * Handles the common gotchas you hit when pulling Nepali text out of mixed
 * sources (HTML, OCR, third-party APIs, copy-paste from Google Docs):
 *
 *  - **NFC composition** — the same visible character can come in either
 *    pre-composed or decomposed form. Always normalize to NFC. Note that
 *    the nukta letters (क़, ख़, ड़ …) are in the Unicode composition
 *    exclusion list, so NFC maps them *to* the decomposed form
 *    (`क` + U+093C). Both spellings therefore converge on one canonical
 *    output, which is what matters for matching.
 *  - **Zero-width joiners** — ZWNJ (U+200C) and ZWJ (U+200D) often slip into
 *    text from old IMEs and don't change rendering. They DO break exact-match
 *    search. Strip them by default.
 *  - **Trailing whitespace + non-breaking spaces** — collapse.
 */

import { assertString, stripZeroWidthChars } from "./internal.js";

/** Options for `normalize`. */
export interface NormalizeOptions {
  /** Strip ZWNJ (U+200C) and ZWJ (U+200D). Default `true`. */
  readonly stripZeroWidth?: boolean;
  /** Collapse runs of whitespace (incl. NBSP) to single space and trim. Default `true`. */
  readonly collapseWhitespace?: boolean;
  /** Apply Unicode NFC. Default `true`. */
  readonly nfc?: boolean;
}

const WHITESPACE_RE = /[\s ]+/gu;

/**
 * Normalize Devanagari text. Returns a clean, search/index-friendly string.
 *
 * The result is idempotent: `normalize(normalize(x)) === normalize(x)`.
 *
 * @example
 * normalize("नेपा‌ल");        // "नेपाल"  (ZWNJ stripped)
 * normalize("क़");                  // "क़"     (canonical nukta form)
 * normalize("  नेपाल  ");           // "नेपाल"  (whitespace collapsed)
 */
export function normalize(input: string, options: NormalizeOptions = {}): string {
  assertString(input, "normalize");
  const {
    stripZeroWidth = true,
    collapseWhitespace = true,
    nfc = true,
  } = options;
  let s = input;
  if (nfc) s = s.normalize("NFC");
  if (stripZeroWidth) s = stripZeroWidthChars(s);
  if (collapseWhitespace) s = s.replace(WHITESPACE_RE, " ").trim();
  return s;
}

/**
 * Strip ZWNJ / ZWJ only. Useful when you want to keep whitespace and casing
 * intact (e.g., when displaying text in the UI) but eliminate invisible
 * codepoints that break search.
 */
export function stripZeroWidth(input: string): string {
  assertString(input, "stripZeroWidth");
  return stripZeroWidthChars(input);
}

/**
 * NFC-normalize only. Devanagari text from older OCR / DTP tools is often
 * decomposed; `String.prototype.normalize("NFC")` is the canonical fix.
 */
export function toNFC(input: string): string {
  assertString(input, "toNFC");
  return input.normalize("NFC");
}
