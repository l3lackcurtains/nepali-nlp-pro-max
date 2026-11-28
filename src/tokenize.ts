/**
 * Sentence / word / character tokenizers for Nepali Devanagari text.
 *
 * Rules:
 *  - Sentence splits on `।` (poorna virama / U+0964), `॥` (U+0965), `?`
 *    and `!` when they are followed by whitespace or the end of the string.
 *    A Latin `.` never splits: it is far too noisy in mixed text (decimals,
 *    abbreviations, domains), so `.` is deliberately left alone.
 *  - Word splits on whitespace + Devanagari/Latin punctuation.
 *  - Character iteration uses Unicode code points (handles surrogate pairs
 *    and combining marks gracefully).
 *
 * The sentence and word tokenizers run NFC normalization and drop
 * ZWNJ / ZWJ first, so callers don't have to.
 */

import { assertString, stripZeroWidthChars } from "./internal.js";

/** Punctuation that separates words (Devanagari + Latin). */
const WORD_SEPARATOR_RE =
  /[\s।॥,;:()'"‘’“”.?!|/\\\[\]{}<>—–−…\-]+/u;

/**
 * Tokenize text into sentences. Splits on `।`, `॥`, `?`, `!` while keeping
 * the punctuation attached to the preceding sentence.
 *
 * @example
 * tokenizeSentences("नमस्ते। तपाईंलाई कस्तो छ?");
 * // ["नमस्ते।", "तपाईंलाई कस्तो छ?"]
 */
export function tokenizeSentences(text: string): string[] {
  assertString(text, "tokenizeSentences");
  if (text.length === 0) return [];
  const normalized = stripZeroWidthChars(text.normalize("NFC")).trim();
  if (normalized.length === 0) return [];

  // Walk through; whenever we hit a sentence-ending punctuation followed by
  // whitespace (or end-of-string), close the current sentence.
  const out: string[] = [];
  let buf = "";
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!;
    buf += ch;
    if (ch === "।" || ch === "॥" || ch === "?" || ch === "!") {
      // Lookahead: peek next non-punct char. If whitespace or EOS, close.
      const next = normalized[i + 1];
      if (next === undefined || /\s/u.test(next)) {
        out.push(buf.trim());
        buf = "";
      }
    }
  }
  if (buf.trim().length > 0) out.push(buf.trim());
  // Filter empties from edge cases.
  return out.filter((s) => s.length > 0);
}

/**
 * Tokenize text into words. Splits on whitespace + Devanagari/Latin
 * punctuation. Returns the bare word strings (no punctuation, no whitespace).
 *
 * @example
 * tokenizeWords("म नेपालमा बस्छु।");
 * // ["म", "नेपालमा", "बस्छु"]
 */
export function tokenizeWords(text: string): string[] {
  assertString(text, "tokenizeWords");
  if (text.length === 0) return [];
  return stripZeroWidthChars(text.normalize("NFC"))
    .split(WORD_SEPARATOR_RE)
    .filter((s) => s.length > 0);
}

/**
 * Iterate text by Unicode scalar (code point). Useful when you need
 * char-level analysis without breaking surrogate pairs.
 *
 * @example
 * tokenizeCharacters("नेपाल"); // ["न", "े", "प", "ा", "ल"]
 */
export function tokenizeCharacters(text: string): string[] {
  assertString(text, "tokenizeCharacters");
  if (text.length === 0) return [];
  return [...text.normalize("NFC")];
}
