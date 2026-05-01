/**
 * Light suffix-stripping stemmer for Nepali. Strips common case markers,
 * postpositions, plural markers, and verb auxiliaries.
 *
 * Strategy: try each suffix from `CASE_MARKERS` (sorted longest-first) and
 * strip the first match. Reject strips that would leave a residue shorter
 * than `minResidue` (default 2 — avoids over-stripping single-syllable
 * roots).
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
import type { StemOptions } from "./types.js";

/** Strip one matching suffix from `word`. */
export function stem(word: string, options: StemOptions = {}): string {
  if (typeof word !== "string" || word.length === 0) return word;
  const { suffixes = CASE_MARKERS, minResidue = 2 } = options;
  for (const sfx of suffixes) {
    if (word.length - sfx.length >= minResidue && word.endsWith(sfx)) {
      return word.slice(0, -sfx.length);
    }
  }
  return word;
}

/** Stem an array of tokens. */
export function stemAll(
  tokens: readonly string[],
  options: StemOptions = {},
): string[] {
  return tokens.map((t) => stem(t, options));
}

/** The default suffix list used by the stemmer. */
export { CASE_MARKERS };
