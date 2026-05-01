/**
 * Devanagari text normalization.
 *
 * Handles the common gotchas you hit when pulling Nepali text out of mixed
 * sources (HTML, OCR, third-party APIs, copy-paste from Google Docs):
 *
 *  - **NFC composition** — the same visible character can come in either
 *    pre-composed or decomposed form. Always normalize to NFC.
 *  - **Zero-width joiners** — ZWNJ (U+200C) and ZWJ (U+200D) often slip into
 *    text from old IMEs and don't change rendering. They DO break exact-match
 *    search. Strip them by default.
 *  - **Nukta variants** — old text uses pre-composed nukta forms (क़ U+0958)
 *    while modern Unicode prefers decomposed (क + U+093C). NFC handles this.
 *  - **Trailing whitespace + non-breaking spaces** — collapse.
 */

/** Options for `normalize`. */
export interface NormalizeOptions {
  /** Strip ZWNJ (U+200C) and ZWJ (U+200D). Default `true`. */
  readonly stripZeroWidth?: boolean;
  /** Collapse runs of whitespace (incl. NBSP) to single space and trim. Default `true`. */
  readonly collapseWhitespace?: boolean;
  /** Apply Unicode NFC. Default `true`. */
  readonly nfc?: boolean;
}

const ZERO_WIDTH_RE = /[‌‍]/gu;
const WHITESPACE_RE = /[\s ]+/gu;

/**
 * Normalize Devanagari text. Returns a clean, search/index-friendly string.
 *
 * @example
 * normalize("नेपा‌ल");        // "नेपाल"  (ZWNJ stripped)
 * normalize("क़");                  // "क़"     (decomposed, NFC reapplies)
 * normalize("  नेपाल  ");           // "नेपाल"  (whitespace collapsed)
 */
export function normalize(input: string, options: NormalizeOptions = {}): string {
  const {
    stripZeroWidth = true,
    collapseWhitespace = true,
    nfc = true,
  } = options;
  let s = input;
  if (nfc) s = s.normalize("NFC");
  if (stripZeroWidth) s = s.replace(ZERO_WIDTH_RE, "");
  if (collapseWhitespace) s = s.replace(WHITESPACE_RE, " ").trim();
  return s;
}

/**
 * Strip ZWNJ / ZWJ only. Useful when you want to keep whitespace and casing
 * intact (e.g., when displaying text in the UI) but eliminate invisible
 * codepoints that break search.
 */
export function stripZeroWidth(input: string): string {
  return input.replace(ZERO_WIDTH_RE, "");
}

/**
 * NFC-normalize only. Devanagari text from older OCR / DTP tools is often
 * decomposed; `String.prototype.normalize("NFC")` is the canonical fix.
 */
export function toNFC(input: string): string {
  return input.normalize("NFC");
}
