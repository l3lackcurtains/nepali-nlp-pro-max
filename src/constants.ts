/**
 * Curated Nepali NLP constants — stopwords, case markers, number words,
 * Unicode block boundaries.
 *
 * Stopword list compiled from common Nepali NLP corpora (Sitaula 2021, NepaliKit
 * default set), de-duplicated and pruned to a moderate-size base. Use the
 * `removeStopwords` options to extend or exclude per-app.
 *
 * The exported collections are immutable: `STOPWORDS.add(...)` and
 * `NUMBER_WORDS.set(...)` throw a `TypeError` instead of silently
 * corrupting state shared by every consumer of the package.
 */

import { immutableMap, immutableSet } from "./internal.js";

/** Devanagari Unicode block: U+0900 .. U+097F (main) + U+A8E0..A8FF (extended). */
export const DEVANAGARI_BLOCK_RE = /[ऀ-ॿ꣠-ꣿ]/u;

/**
 * Latin-script letters (Basic Latin, Latin-1 Supplement, Latin Extended-A/B,
 * and the Latin blocks used by Vietnamese loanwords).
 *
 * Script-aware rather than a raw code-point range: `À-ɏ` also contains
 * `×` (U+00D7) and `÷` (U+00F7), which are math symbols, not Latin
 * letters, and must not classify a string as Latin.
 */
export const LATIN_BLOCK_RE = /[\p{Script=Latin}]/u;

/** Devanagari digit block: U+0966 (०) .. U+096F (९). */
export const DEVANAGARI_DIGITS_RE = /[०-९]/u;

/**
 * Case markers / postpositions / common suffixes that the light stemmer
 * strips. Sorted **descending** by length so the longest match wins.
 *
 * Categories:
 *  - Case markers (विभक्ति): ले, लाई, बाट, को, मा, सँग, सम्म, द्वारा, बारे, तर्फ
 *  - Plural / collective: हरू
 *  - Possessive variants: को, की, का, हरूको, हरूका, हरूकी
 *  - Common verb endings: छ, छन्, छु, छिन्, थियो, थिए, थिएन
 */
export const CASE_MARKERS: readonly string[] = Object.freeze(
  (
    [
      // longest first — composite plural+possessive
      "हरूकोलागि",
      "हरूकालागि",
      "हरूको",
      "हरूका",
      "हरूकी",
      "हरूले",
      "हरूलाई",
      "हरूमा",
      "हरूबाट",
      "हरूसँग",
      "हरूसम्म",

      // common postpositions
      "द्वारा",
      "तर्फबाट",
      "बीचमा",
      "बारेमा",
      "सम्मको",
      "सँगको",
      "तर्फको",
      "बारे",
      "सम्म",
      "सँग",
      "लागि",
      "बाट",
      "तर्फ",
      "तिर",

      // perfect-aspect verb suffixes — independent-vowel form (after vowel stem)
      "एका",
      "एकी",
      "एको",
      // perfect-aspect verb suffixes — vowel-sign form (after consonant stem)
      "ेका",
      "ेकी",
      "ेको",

      // common verb endings (auxiliaries)
      "थिएन",
      "हुनेछ",
      "हुन्छ",
      "हुने",
      "थियो",
      "थिए",
      "छन्",
      "छिन्",
      "छु",
      "छौ",

      // single-syllable case markers
      "लाई",
      "ले",
      "को",
      "की",
      "का",
      "मा",

      // verb-form suffixes (infinitive / continuous)
      "नु",
      "दै",

      // plural marker
      "हरू",

      // present aux
      "छ",
    ] as const
  )
    .slice()
    .sort((a, b) => b.length - a.length),
);

/**
 * Curated Nepali stopword list — pronouns, particles, conjunctions, common
 * auxiliaries, and intensifiers. ~220 words. Override via `StopwordOptions.extra`
 * / `exclude` if your domain needs different filtering.
 *
 * Only function words live here: pronouns, particles, conjunctions,
 * quantifiers and auxiliaries. Content adjectives (e.g. "राम्रो", "ठूलो",
 * "नयाँ") are deliberately **not** stopwords — they carry the meaning a user
 * searches for ("ठूलो भूकम्प", "राम्रो खेल") and dropping them wrecks
 * relevance for any downstream index, classifier or sentiment analyser.
 */
export const STOPWORDS: ReadonlySet<string> = immutableSet([
  // pronouns (1st/2nd/3rd person)
  "म", "मेरो", "मेरी", "मलाई", "मैले", "मसँग",
  "हामी", "हाम्रो", "हाम्री", "हामीलाई", "हामीले", "हामीसँग",
  "तँ", "तेरो", "तँलाई", "तँले",
  "तिमी", "तिम्रो", "तिमीले", "तिमीलाई",
  "तपाईं", "तपाईंको", "तपाईंलाई", "तपाईंले",
  "ऊ", "उसको", "उसले", "उसलाई", "ऊलाई",
  "उहाँ", "उहाँको", "उहाँलाई", "उहाँले",
  "उनी", "उनको", "उनले", "उनलाई",
  "उनीहरू", "उनीहरूको", "उनीहरूले", "उनीहरूलाई",

  // demonstratives
  "यो", "यी", "यस", "यसको", "यसलाई", "यसले", "यसमा", "यसैले",
  "त्यो", "ती", "त्यस", "त्यसको", "त्यसलाई", "त्यसले", "त्यसमा", "त्यस्तो",

  // interrogatives
  "के", "क", "कुन", "कस्तो", "कति", "कहाँ", "कहिले", "किन", "कसरी", "कसले", "कसको", "कसलाई",

  // particles / adverbs
  "पनि", "मात्र", "मात्रै", "नै", "त", "है", "हो",
  "अब", "अहिले", "अघि", "पछि", "पहिले", "उसो", "तब", "तर्सेपछि", "त्यसपछि",
  "यहाँ", "त्यहाँ", "यता", "उता", "कता", "जता",
  "यसरी", "त्यसरी", "जसरी",

  // conjunctions
  "र", "अनि", "तर", "तथा", "अथवा", "या", "वा", "अर्थात्", "किनकि", "कि", "भने", "नत्र", "नभए",
  "साथै", "थप", "बाहेक",

  // quantifiers
  "सबै", "सबैले", "सबैलाई", "सबैको", "सबैमा",
  "केही", "केहीले", "केहीलाई",
  "कुनै", "कुनैले", "कुनैमा",
  "धेरै", "थोरै", "जति", "उति", "यति",
  "एक", "एउटा", "एउटी",

  // common auxiliaries / "to be" forms
  "हुन्", "हुनु", "हुने", "हुनेछ", "हुन्छ", "हुँदै", "भयो", "भएको", "भएन",
  "थियो", "थिए", "थिएन", "थिईन्", "थिएनन्",
  "छ", "छन्", "छिन्", "छु", "छौं", "छौ",
  "गर्छ", "गर्छन्", "गर्छु", "गर्ने", "गर्नु", "गरेको", "गरेन", "गरे",
  "रहन्छ", "रहनु", "रहेको",
  "देखिन्छ", "देखिए",

  // verb particles / infinitive markers
  "गर्न", "जान", "आउन", "हुन", "भन्न",

  // negatives / affirmations
  "होइन", "होइनन्", "नहुने", "नभई", "बिना", "विना",

  // common postpositions when used as standalone
  "मा", "ले", "को", "लाई", "बाट", "सँग", "द्वारा", "सम्म", "बारे", "तर्फ", "लागि", "तिर", "हरू",

  // reflexive
  "आफू", "आफूले", "आफूलाई", "आफ्नो", "आफ्नी", "आफ्ना",

  // reportative / quotative
  "भन्ने", "भनेर", "भनी", "भन्यो",

  // common participles / aspect markers
  "गरी", "गरेका", "गरेकी", "गरिएको", "गराइएको",
  "लागेको", "लागेकी", "रहेका", "रहेकी",
  "आएको", "आएका", "आएकी", "गएको", "गएका", "गएकी",

  // discourse / sequencer
  "त्यसकारण", "त्यसैले", "त्यसकारणले", "त्यसैगरी",
  "अर्को", "अर्का", "अर्की",

  // expressions of degree
  "एकदम", "साह्रै", "बढी", "अति", "अझै", "अझ",
]);

/**
 * Number-word values (Devanagari) used by `extractNumbers`. Subset of what
 * `nepali-numbers-pro-max` exposes — kept self-contained so this package
 * has zero deps.
 *
 * The map is immutable: `NUMBER_WORDS.set(...)` throws a `TypeError`.
 */
export const NUMBER_WORDS: ReadonlyMap<string, bigint> = immutableMap([
  // 0-9
  ["शून्य", 0n], ["एक", 1n], ["दुई", 2n], ["तीन", 3n], ["चार", 4n],
  ["पाँच", 5n], ["छ", 6n], ["सात", 7n], ["आठ", 8n], ["नौ", 9n],
  // 10-19
  ["दश", 10n], ["एघार", 11n], ["बाह्र", 12n], ["तेह्र", 13n], ["चौध", 14n],
  ["पन्ध्र", 15n], ["सोह्र", 16n], ["सत्र", 17n], ["अठार", 18n], ["उन्नाइस", 19n],
  // 20-29
  ["बीस", 20n], ["एक्काइस", 21n], ["बाइस", 22n], ["तेइस", 23n], ["चौबीस", 24n],
  ["पच्चीस", 25n], ["छब्बीस", 26n], ["सत्ताइस", 27n], ["अठ्ठाइस", 28n], ["उनन्तिस", 29n],
  // 30-39
  ["तीस", 30n], ["एकतीस", 31n], ["बत्तीस", 32n], ["तेत्तीस", 33n], ["चौँतीस", 34n],
  ["पैँतीस", 35n], ["छत्तीस", 36n], ["सैँतीस", 37n], ["अठतीस", 38n], ["उनन्चालीस", 39n],
  // 40-49
  ["चालीस", 40n], ["एकचालीस", 41n], ["बयालीस", 42n], ["त्रिचालीस", 43n], ["चवालीस", 44n],
  ["पैँतालीस", 45n], ["छयालीस", 46n], ["सतचालीस", 47n], ["अठचालीस", 48n], ["उनन्चास", 49n],
  // 50-59
  ["पचास", 50n], ["एकाउन्न", 51n], ["बाउन्न", 52n], ["त्रिपन्न", 53n], ["चवन्न", 54n],
  ["पचपन्न", 55n], ["छपन्न", 56n], ["सन्ताउन्न", 57n], ["अन्ठाउन्न", 58n], ["उनन्साठी", 59n],
  // 60-69
  ["साठी", 60n], ["एकसट्ठी", 61n], ["बैसट्ठी", 62n], ["त्रिसट्ठी", 63n], ["चौंसट्ठी", 64n],
  ["पैंसट्ठी", 65n], ["छैसट्ठी", 66n], ["सतसट्ठी", 67n], ["अठसट्ठी", 68n], ["उनन्सत्तरी", 69n],
  // 70-79
  ["सत्तरी", 70n], ["एकहत्तर", 71n], ["बहत्तर", 72n], ["त्रिहत्तर", 73n], ["चौहत्तर", 74n],
  ["पचहत्तर", 75n], ["छहत्तर", 76n], ["सतहत्तर", 77n], ["अठहत्तर", 78n], ["उनासी", 79n],
  // 80-89
  ["असी", 80n], ["एकासी", 81n], ["बयासी", 82n], ["त्रियासी", 83n], ["चौरासी", 84n],
  ["पचासी", 85n], ["छयासी", 86n], ["सतासी", 87n], ["अठासी", 88n], ["उनान्नब्बे", 89n],
  // 90-99
  ["नब्बे", 90n], ["एकानब्बे", 91n], ["बयानब्बे", 92n], ["त्रियानब्बे", 93n], ["चौरानब्बे", 94n],
  ["पन्चानब्बे", 95n], ["छयानब्बे", 96n], ["सन्तानब्बे", 97n], ["अन्ठानब्बे", 98n], ["उनान्सय", 99n],
  // hundred + scales
  ["सय", 100n],
  ["हजार", 1_000n],
  ["लाख", 100_000n],
  ["करोड", 10_000_000n],
  ["अर्ब", 1_000_000_000n],
  ["खर्ब", 100_000_000_000n],
  ["नील", 10_000_000_000_000n],
  ["पद्म", 1_000_000_000_000_000n],
  ["शंख", 100_000_000_000_000_000n],
  ["महाशंख", 10_000_000_000_000_000_000n],
]);
