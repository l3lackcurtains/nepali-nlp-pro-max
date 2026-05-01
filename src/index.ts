/**
 * `nepali-nlp-pro-max` — Nepali natural-language processing utilities.
 *
 * @packageDocumentation
 *
 * @example
 * ```ts
 * import {
 *   normalize, tokenizeSentences, tokenizeWords,
 *   removeStopwords, stem, isDevanagari, extractNumbers,
 * } from "nepali-nlp-pro-max";
 *
 * const text = "म नेपालमा बस्छु। तपाईंलाई कस्तो छ?";
 * const cleaned = normalize(text);                          // ZWNJ-stripped, NFC, trimmed
 * const sentences = tokenizeSentences(cleaned);             // ["म नेपालमा बस्छु।", "तपाईंलाई कस्तो छ?"]
 * const words = tokenizeWords(sentences[0]!);                // ["म", "नेपालमा", "बस्छु"]
 * const content = removeStopwords(words).map((w) => stem(w)); // ["नेपाल", "बस्"]
 *
 * isDevanagari("नेपाल");                                     // true
 * extractNumbers("मलाई २ लाख ५ हजार चाहिन्छ");
 * // [{ value: 205000n, raw: "२ लाख ५ हजार", start, end }]
 * ```
 */

// ---------- Constants ----------
export {
  CASE_MARKERS,
  DEVANAGARI_BLOCK_RE,
  DEVANAGARI_DIGITS_RE,
  LATIN_BLOCK_RE,
  NUMBER_WORDS,
  STOPWORDS,
} from "./constants.js";

// ---------- Normalize ----------
export {
  type NormalizeOptions,
  normalize,
  stripZeroWidth,
  toNFC,
} from "./normalize.js";

// ---------- Script detection ----------
export {
  containsDevanagari,
  containsLatin,
  detectScript,
  isDevanagari,
  mixedScriptRatio,
} from "./script.js";

// ---------- Tokenize ----------
export {
  tokenizeCharacters,
  tokenizeSentences,
  tokenizeWords,
} from "./tokenize.js";

// ---------- Stopwords ----------
export {
  isStopword,
  removeStopwords,
} from "./stopwords.js";

// ---------- Stemmer ----------
export {
  stem,
  stemAll,
} from "./stem.js";

// ---------- Number-word extraction ----------
export {
  extractNumbers,
  parseNumberWord,
} from "./numbers.js";

// ---------- Types ----------
export type {
  NumberMatch,
  Script,
  StemOptions,
  StopwordOptions,
} from "./types.js";
