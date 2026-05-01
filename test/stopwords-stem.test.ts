import { describe, expect, it } from "vitest";
import {
  STOPWORDS,
  isStopword,
  removeStopwords,
  stem,
  stemAll,
} from "../src/index.js";

describe("stopwords", () => {
  it("common pronouns + particles are stopwords", () => {
    expect(isStopword("म")).toBe(true);
    expect(isStopword("र")).toBe(true);
    expect(isStopword("तर")).toBe(true);
    expect(isStopword("पनि")).toBe(true);
    expect(isStopword("छ")).toBe(true);
  });

  it("content words are not stopwords", () => {
    expect(isStopword("नेपाल")).toBe(false);
    expect(isStopword("किताब")).toBe(false);
  });

  it("removeStopwords", () => {
    expect(removeStopwords(["म", "नेपालमा", "बस्छु"])).toEqual([
      "नेपालमा",
      "बस्छु",
    ]);
  });

  it("removeStopwords with extra", () => {
    expect(
      removeStopwords(["समाचार", "नेपाल"], { extra: ["समाचार"] }),
    ).toEqual(["नेपाल"]);
  });

  it("removeStopwords with exclude (keep an originally-stopword)", () => {
    const out = removeStopwords(["र", "नेपाल"], { exclude: ["र"] });
    expect(out).toEqual(["र", "नेपाल"]);
  });

  it("custom stopwords replaces default", () => {
    const out = removeStopwords(["म", "नेपाल"], { stopwords: ["नेपाल"] });
    expect(out).toEqual(["म"]);
  });

  it("STOPWORDS list has 200+ entries", () => {
    expect(STOPWORDS.size).toBeGreaterThanOrEqual(200);
  });
});

describe("stem", () => {
  it("strips locative -मा", () => {
    expect(stem("नेपालमा")).toBe("नेपाल");
  });

  it("strips plural -हरू", () => {
    expect(stem("किताबहरू")).toBe("किताब");
  });

  it("strips composite -हरूले", () => {
    expect(stem("मानिसहरूले")).toBe("मानिस");
  });

  it("strips dative -लाई", () => {
    expect(stem("रामलाई")).toBe("राम");
  });

  it("strips ablative -बाट", () => {
    expect(stem("घरबाट")).toBe("घर");
  });

  it("strips genitive -को", () => {
    expect(stem("नेपालको")).toBe("नेपाल");
  });

  it("does not over-strip short words", () => {
    expect(stem("मा")).toBe("मा");
    expect(stem("को")).toBe("को");
    expect(stem("बस्")).toBe("बस्");
  });

  it("respects minResidue option", () => {
    // "हरू" with default minResidue=2 would keep word as-is (residue 0).
    expect(stem("हरू")).toBe("हरू");
  });

  it("stemAll batches", () => {
    expect(stemAll(["नेपालमा", "किताबहरू", "र"])).toEqual([
      "नेपाल",
      "किताब",
      "र",
    ]);
  });

  it("strips infinitive -नु", () => {
    expect(stem("ल्याउनु")).toBe("ल्याउ");
    expect(stem("गर्नु")).toBe("गर्");
  });

  it("strips continuous -दै", () => {
    expect(stem("बस्दै")).toBe("बस्");
  });

  it("strips perfect-aspect -एको / -एका / -एकी", () => {
    // Vowel-sign forms (consonant-ending stem)
    expect(stem("गरेको")).toBe("गर");
    expect(stem("लागेकी")).toBe("लाग");
    // Independent-vowel form on a 4-char word — minResidue blocks the 3-char
    // strip and falls back to का (residue भए is a valid past-perfective base).
    expect(stem("भएका")).toBe("भए");
  });
});
