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
import type { StopwordOptions } from "./types.js";

/**
 * Build the active stopword set from options. Combines the bundled defaults
 * (or a custom `stopwords` list) with `extra` and `exclude`.
 */
function buildSet(options: StopwordOptions = {}): ReadonlySet<string> {
  const base = options.stopwords
    ? options.stopwords instanceof Set
      ? new Set(options.stopwords)
      : new Set(options.stopwords as readonly string[])
    : new Set(STOPWORDS);
  if (options.extra) {
    for (const w of options.extra) base.add(w);
  }
  if (options.exclude) {
    for (const w of options.exclude) base.delete(w);
  }
  return base;
}

/** True if `word` is in the active stopword set. */
export function isStopword(word: string, options: StopwordOptions = {}): boolean {
  const set = buildSet(options);
  return set.has(word);
}

/** Remove stopwords from an array of tokens. */
export function removeStopwords(
  tokens: readonly string[],
  options: StopwordOptions = {},
): string[] {
  const set = buildSet(options);
  return tokens.filter((t) => !set.has(t));
}

/** The bundled default stopword list (read-only). */
export { STOPWORDS };
