/**
 * Script detection — useful when routing text through different pipelines
 * (e.g., Devanagari → Nepali NLP, Latin → English NLP, mixed → both).
 *
 * @example
 * isDevanagari("नमस्ते");         // true   (every char is Devanagari)
 * isDevanagari("Hello");           // false
 * containsDevanagari("Hi नमस्ते"); // true
 * detectScript("Hi नमस्ते");       // "mixed"
 * mixedScriptRatio("Hi नमस्ते");   // 0.75   (6 Devanagari ÷ 8 code points)
 */

import { DEVANAGARI_BLOCK_RE, LATIN_BLOCK_RE } from "./constants.js";
import { assertString } from "./internal.js";
import type { Script } from "./types.js";

/**
 * Characters that carry no script information: whitespace, punctuation,
 * symbols, and format / control characters (ZWNJ, ZWJ, bidi marks …).
 */
const IGNORABLE_RE = /[\s\p{P}\p{S}\p{C}]/u;

/**
 * True if EVERY non-whitespace, non-punctuation char is in the Devanagari block.
 *
 * Zero-width and control characters are ignored, so `"नेपा‌ल"` (with a
 * ZWNJ) is still recognised as Devanagari.
 */
export function isDevanagari(s: string): boolean {
  assertString(s, "isDevanagari");
  if (!s) return false;
  let sawAny = false;
  for (const ch of s) {
    if (IGNORABLE_RE.test(ch)) continue;
    if (DEVANAGARI_BLOCK_RE.test(ch)) {
      sawAny = true;
      continue;
    }
    return false;
  }
  return sawAny;
}

/** True if AT LEAST ONE Devanagari character is present. */
export function containsDevanagari(s: string): boolean {
  assertString(s, "containsDevanagari");
  if (!s) return false;
  return DEVANAGARI_BLOCK_RE.test(s);
}

/** True if AT LEAST ONE Latin (A-Z / a-z) character is present. */
export function containsLatin(s: string): boolean {
  assertString(s, "containsLatin");
  if (!s) return false;
  return LATIN_BLOCK_RE.test(s);
}

/**
 * Classify the script of a string.
 *  - `"devanagari"` — only Devanagari (ignoring whitespace + punctuation)
 *  - `"latin"` — only Latin
 *  - `"mixed"` — both present
 *  - `"none"` — neither (digits-only, empty, only punctuation, etc.)
 */
export function detectScript(s: string): Script {
  assertString(s, "detectScript");
  if (!s) return "none";
  const dev = containsDevanagari(s);
  const lat = containsLatin(s);
  if (dev && lat) return "mixed";
  if (dev) return "devanagari";
  if (lat) return "latin";
  return "none";
}

/**
 * Fraction of Devanagari characters relative to all letter characters
 * (Devanagari + Latin). Returns 0 if neither script is present.
 *
 * Devanagari code points are counted as a whole — matras and the virama
 * are Devanagari-only, so they count towards the Devanagari share.
 *
 * Useful for mixed text routing: `> 0.5` → likely Nepali content.
 */
export function mixedScriptRatio(s: string): number {
  assertString(s, "mixedScriptRatio");
  if (!s) return 0;
  let dev = 0;
  let lat = 0;
  for (const ch of s) {
    if (DEVANAGARI_BLOCK_RE.test(ch)) dev++;
    else if (LATIN_BLOCK_RE.test(ch)) lat++;
  }
  const total = dev + lat;
  if (total === 0) return 0;
  return dev / total;
}
