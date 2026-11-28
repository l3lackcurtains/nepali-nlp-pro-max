/**
 * Stopword filtering — remove particles, pronouns, conjunctions, and common
 * auxiliaries so downstream search / classification can focus on content
 * words.
 *
 * @example
 * removeStopwords(["म", "नेपालमा", "बस्छु"]);
 * // ["नेपालमा", "बस्छु"]
 *
 * removeStopwords(tokens, { extra: ["समाचार"] });   // app-specific addition
 * removeStopwords(tokens, { exclude: ["र"] });       // keep "र" for analysis
 */

import { STOPWORDS } from "./constants.js";
import { assertString, assertStringArray, stripZeroWidthChars } from "./internal.js";
import type { StopwordOptions } from "./types.js";

/**
 * The bundled default set. Shared between calls (never mutated) so that
 * `isStopword` in a hot loop does not rebuild a 200+ entry `Set` per call.
 */
const DEFAULT_STOPWORDS: ReadonlySet<string> = new Set(STOPWORDS);

/**
 * Build the active stopword set from options. Combines the bundled defaults
 * (or a custom `stopwords` list) with `extra` and `exclude`.
 */
function buildSet(options: StopwordOptions = {}): ReadonlySet<string> {
  const { stopwords, extra, exclude } = options;
  if (!stopwords && !extra && !exclude) return DEFAULT_STOPWORDS;
  const base = new Set<string>(stopwords ?? DEFAULT_STOPWORDS);
  if (extra) {
    for (const w of extra) base.add(w);
  }
  if (exclude) {
    for (const w of exclude) base.delete(w);
  }
  return base;
}

/**
 * Membership test. Tokens are matched verbatim — the bundled list is
 * entirely Devanagari (which has no letter case) and already in NFC, so
 * exact matching is correct. A token polluted with ZWNJ / ZWJ is still
 * matched against its cleaned form.
 */
function lookup(set: ReadonlySet<string>, word: string): boolean {
  if (set.has(word)) return true;
  const cleaned = stripZeroWidthChars(word);
  return cleaned !== word && set.has(cleaned);
}

/** True if `word` is in the active stopword set. */
export function isStopword(word: string, options: StopwordOptions = {}): boolean {
  assertString(word, "isStopword");
  return lookup(buildSet(options), word);
}

/** Remove stopwords from an array of tokens. */
export function removeStopwords(
  tokens: readonly string[],
  options: StopwordOptions = {},
): string[] {
  assertStringArray(tokens, "removeStopwords");
  const set = buildSet(options);
  return tokens.filter((t) => !lookup(set, t));
}

/** The bundled default stopword list (read-only). */
export { STOPWORDS };
