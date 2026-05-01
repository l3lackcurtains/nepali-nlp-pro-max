import { describe, expect, it } from "vitest";
import { extractNumbers, parseNumberWord } from "../src/index.js";

describe("parseNumberWord", () => {
  it("simple numbers", () => {
    expect(parseNumberWord("एक")).toBe(1n);
    expect(parseNumberWord("पच्चीस")).toBe(25n);
    expect(parseNumberWord("एक सय")).toBe(100n);
    expect(parseNumberWord("एक सय पच्चीस")).toBe(125n);
  });

  it("thousands / lakh / crore", () => {
    expect(parseNumberWord("दुई हजार")).toBe(2000n);
    expect(parseNumberWord("एक लाख")).toBe(100000n);
    expect(parseNumberWord("एक करोड पच्चीस लाख")).toBe(12500000n);
  });

  it("Devanagari digit + word mix", () => {
    expect(parseNumberWord("२ लाख ५ हजार")).toBe(205000n);
    expect(parseNumberWord("१० करोड")).toBe(100000000n);
  });

  it("ASCII digit + word mix", () => {
    expect(parseNumberWord("5 हजार")).toBe(5000n);
  });

  it("returns null for non-numbers", () => {
    expect(parseNumberWord("नेपाल")).toBeNull();
    expect(parseNumberWord("")).toBeNull();
  });
});

describe("extractNumbers", () => {
  it("finds embedded number in a sentence", () => {
    const text = "मलाई २ लाख ५ हजार रुपैयाँ चाहिन्छ।";
    const matches = extractNumbers(text);
    expect(matches.length).toBe(1);
    expect(matches[0]?.value).toBe(205000n);
    expect(matches[0]?.raw).toBe("२ लाख ५ हजार");
    // start should fall on `२`
    expect(text.slice(matches[0]?.start, matches[0]?.end)).toBe("२ लाख ५ हजार");
  });

  it("multiple numbers in one text", () => {
    const text = "एक करोड पच्चीस लाख र दुई हजार";
    const matches = extractNumbers(text);
    expect(matches).toHaveLength(2);
    expect(matches[0]?.value).toBe(12500000n);
    expect(matches[1]?.value).toBe(2000n);
  });

  it("text with no numbers", () => {
    expect(extractNumbers("नेपाल राम्रो देश हो।")).toEqual([]);
  });

  it("empty input", () => {
    expect(extractNumbers("")).toEqual([]);
  });

  it("digit-only run", () => {
    const text = "जम्मा 1500 जना";
    const matches = extractNumbers(text);
    expect(matches[0]?.value).toBe(1500n);
  });

  it("Indian-style comma grouping", () => {
    expect(extractNumbers("१,२३,४५६ रुपैयाँ")[0]?.value).toBe(123456n);
    expect(extractNumbers("1,234,567 NPR")[0]?.value).toBe(1234567n);
  });

  it("decimal scale: २.५ लाख → 250000", () => {
    expect(extractNumbers("२.५ लाख")[0]?.value).toBe(250000n);
  });

  it("decimal scale combined: १.५ करोड २५ लाख", () => {
    expect(extractNumbers("१.५ करोड २५ लाख")[0]?.value).toBe(17500000n);
  });

  it("real-comma punctuation NOT stripped (५ केटा, ३ केटी)", () => {
    const matches = extractNumbers("५ केटा, ३ केटी");
    expect(matches).toHaveLength(2);
    expect(matches[0]?.value).toBe(5n);
    expect(matches[1]?.value).toBe(3n);
  });

  it("parseNumberWord with comma-grouped digits", () => {
    expect(parseNumberWord("१,२३,४५६")).toBe(123456n);
  });

  it("parseNumberWord with decimal scale", () => {
    expect(parseNumberWord("२.५ लाख")).toBe(250000n);
  });
});
