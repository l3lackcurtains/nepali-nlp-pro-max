/**
 * Light suffix-stripping stemmer for Nepali. Strips common case markers,
 * postpositions, plural markers, and verb auxiliaries.
 *
 * Strategy: find the **longest** suffix in the list that the word ends with
 * and strip it. Reject strips that would leave a residue shorter than
 * `minResidue` (default 2 — avoids over-stripping single-syllable roots).
 * The longest match wins regardless of the order the suffixes are given in.
 *
 * @example
 * stem("नेपालमा");      // "नेपाल"
 * stem("किताबहरू");     // "किताब"
 * stem("मानिसहरूले");   // "मानिस"
 * stem("बस्");          // "बस्"   (already short, no strip)
 *
 * stemAll(["नेपालमा", "किताबहरू", "र"]);
 * // ["नेपाल", "किताब", "र"]
 */

import { CASE_MARKERS } from "./constants.js";
import { assertString, assertStringArray } from "./internal.js";
import type { StemOptions } from "./types.js";

/**
 * Strip one matching suffix from `word`.
 *
 * The longest matching suffix is removed. A suffix is only considered when
 * the remaining stem is at least `minResidue` characters long.
 */
export function stem(word: string, options: StemOptions = {}): string {
  assertString(word, "stem");
  if (word.length === 0) return word;
  const { suffixes = CASE_MARKERS, minResidue = 2 } = options;
  let best = "";
  for (const sfx of suffixes) {
    if (sfx.length <= best.length) continue;
    if (word.length - sfx.length < minResidue) continue;
    if (!word.endsWith(sfx)) continue;
    best = sfx;
  }
  return best.length > 0 ? word.slice(0, -best.length) : word;
}

/** Stem an array of tokens. */
export function stemAll(
  tokens: readonly string[],
  options: StemOptions = {},
): string[] {
  assertStringArray(tokens, "stemAll");
  return tokens.map((t) => stem(t, options));
}

/** The default suffix list used by the stemmer. */
export { CASE_MARKERS };
