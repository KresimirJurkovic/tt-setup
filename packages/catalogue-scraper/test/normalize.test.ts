import { describe, expect, it } from "vitest";
import {
  cleanModel,
  modelKey,
  parseHandles,
  parseMm,
  parsePlies,
  parseRating,
  parseSize,
  parseStyle,
  parseWeight,
} from "../src/lib/normalize.ts";

describe("parseWeight", () => {
  it.each([
    ["85 g ±5", { min: 80, max: 90 }],
    ["85 +- 5", { min: 80, max: 90 }],
    ["88 grams (+-3g)", { min: 85, max: 91 }],
    ["85g +/- 3g", { min: 82, max: 88 }],
    ["88g ±3g", { min: 85, max: 91 }],
    ["80-90g", { min: 80, max: 90 }],
    ["80 - 95", { min: 80, max: 95 }],
    ["87 - 93", { min: 87, max: 93 }],
    ["ca.85g", 85],
    ["approx. 82 g +/-", 82],
    ["Weight: approx. 85g", 85],
    ["85 g", 85],
    ["85", 85],
    ["86,5 g", 86.5],
  ])("%s", (input, expected) => {
    expect(parseWeight(input)).toEqual(expected);
  });

  it.each(["", "No", "-", "n/a", "< 80g", "under 80 g"])("returns null for %j", (input) => {
    expect(parseWeight(input)).toBeNull();
  });
});

describe("parseMm", () => {
  it.each([
    ["5,8 mm", 5.8],
    ["approx. 6.2 mm", 6.2],
    ["6.1", 6.1],
    ["6,1", 6.1],
    ["5.7mm", 5.7],
  ])("%s", (input, expected) => {
    expect(parseMm(input)).toBe(expected);
  });

  it.each(["No", "", "-"])("returns null for %j", (input) => {
    expect(parseMm(input)).toBeNull();
  });
});

describe("parseSize", () => {
  it.each([
    ["157 x 150 mm", { height_mm: 157, width_mm: 150 }],
    ["158mmx152mm", { height_mm: 158, width_mm: 152 }],
    ["h 157, w 150 mm", { height_mm: 157, width_mm: 150 }],
    ["160mm×153mm", { height_mm: 160, width_mm: 153 }],
    ["157 X 150 mm", { height_mm: 157, width_mm: 150 }],
    ["Blade 157 x 150 mm", { height_mm: 157, width_mm: 150 }],
    ["150 x 157 mm", { height_mm: 157, width_mm: 150 }],
  ])("%s", (input, expected) => {
    expect(parseSize(input)).toEqual(expected);
  });

  it("returns null without two numbers", () => {
    expect(parseSize("157 mm")).toBeNull();
  });
});

describe("parsePlies", () => {
  it.each([
    ["5-ply + 2 Super ALC", undefined, { count: 7, composition: "5+2 Super ALC" }],
    ["5+2", undefined, { count: 7, composition: "5+2" }],
    ["5 + 2", "ALC", { count: 7, composition: "5+2 ALC" }],
    ["7 (5+2)", "ARY-c", { count: 7, composition: "5+2 ARY-c" }],
    ["5 ply + 2 carbon", undefined, { count: 7, composition: "5+2 carbon" }],
    ["5-ply, 100% spruce", undefined, { count: 5, composition: "5" }],
    ["5+2 ply", undefined, { count: 7, composition: "5+2" }],
    ["7", undefined, { count: 7, composition: "7" }],
    ["3-ply + 2 Carbon", undefined, { count: 5, composition: "3+2 Carbon" }],
    ["7+2 ply", undefined, { count: 9, composition: "7+2" }],
    ["1+7", undefined, { count: 8, composition: "1+7" }],
    ["3W+2T5000", undefined, { count: 5, composition: "3+2 T5000" }],
    ["5 wood plies + 2 synthetic fibre layers", undefined, { count: 7, composition: "5+2 synthetic fibre layers" }],
    ["7-ply (7 ply)", undefined, { count: 7, composition: "7" }],
    ["five-ply all-wood", undefined, { count: 5, composition: "5" }],
    ["5+2 (Close core fiber)", undefined, { count: 7, composition: "5+2 Close core fiber" }],
  ])("%s (%s)", (input, fibre, expected) => {
    expect(parsePlies(input, fibre)).toEqual({ ...expected, published: input });
  });

  it("returns null when there is no number", () => {
    expect(parsePlies("Veneers with synthetic fiber")).toBeNull();
  });
});

describe("parseHandles", () => {
  it("maps labels in several languages to codes and keeps order unique", () => {
    expect(parseHandles(["Flared", "Straight", "Penhold"])).toEqual({ codes: ["FL", "ST", "PH"], unmapped: [] });
    expect(parseHandles(["konkav", "gerade", "anatomisch", "konisch"]).codes).toEqual(["FL", "ST", "AN", "CO"]);
    expect(parseHandles(["Classic/Straight", "Master/Concave", "Pen/Penhold"]).codes).toEqual(["ST", "FL", "PH"]);
    expect(parseHandles(["Chinese penhold (C-Pen)", "C-Pen", "FL", "fl"]).codes).toEqual(["CS", "FL"]);
    expect(parseHandles(["Japanese Penhold", "JPN", "Korean Penhold"]).codes).toEqual(["JP", "KO"]);
    expect(parseHandles(["flair", "anatomic", "straight"]).codes).toEqual(["FL", "AN", "ST"]);
  });

  it("maps spelling variants seen on brand sites and skips handedness options", () => {
    expect(parseHandles(["flaired", "small flair", "concave-thin", "penfolder"]).codes).toEqual(["FL", "PH"]);
    expect(parseHandles(["Left hander", "Right hander", "links", "rechts"])).toEqual({ codes: [], unmapped: [] });
  });

  it("reports labels it cannot map instead of guessing", () => {
    expect(parseHandles(["Flared", "Mystery grip"])).toEqual({ codes: ["FL"], unmapped: ["Mystery grip"] });
  });
});

describe("parseStyle", () => {
  it.each([
    ["Offensive", ["OFF"]],
    ["OFF, OFF +", ["OFF", "OFF+"]],
    ["Off+", ["OFF+"]],
    ["ALL", ["ALL"]],
    ["All-Round", ["ALL"]],
    ["Allround", ["ALL"]],
    ["Defensive", ["DEF"]],
    ["OFF-/ALL+", ["OFF-", "ALL+"]],
    ["Defensiv", ["DEF"]],
    ["Medium-fast", []],
    ["AR/AR+", ["ALL", "ALL+"]],
    ["ALL+, OFF", ["ALL+", "OFF"]],
  ])("%s", (input, classes) => {
    expect(parseStyle(input)).toEqual({ published: input, classes });
  });
});

describe("parseRating", () => {
  it("keeps the published text and the scale, and a number only when it is plain", () => {
    expect(parseRating("8.3", "STIGA")).toEqual({ published: "8.3", value: 8.3, scale: "STIGA" });
    expect(parseRating("9+", "Tibhar")).toEqual({ published: "9+", value: null, scale: "Tibhar" });
    expect(parseRating("10,5", "x")).toEqual({ published: "10,5", value: 10.5, scale: "x" });
    expect(parseRating(" ", "x")).toBeNull();
  });
});

describe("cleanModel / modelKey", () => {
  it("strips brand and product-type words but keeps diacritics", () => {
    expect(cleanModel("JOOLA", "JOOLA Hugo Calderano KL-c Outer Table Tennis Blade")).toBe("Hugo Calderano KL-c Outer");
    expect(cleanModel("Nittaku", "Nittaku S-5 – S-Series Blade")).toBe("S-5 – S-Series");
    expect(cleanModel("GEWO", "GEWO Holz Aruna Carbon Basic konkav")).toBe("Aruna Carbon Basic");
    expect(cleanModel("Tibhar", "FÉLIX LEBRUN OFF-")).toBe("FÉLIX LEBRUN OFF-");
    expect(cleanModel("Butterfly", "Apolonia ZLC Blade")).toBe("Apolonia ZLC");
    expect(cleanModel("DONIC", "DONIC ORIGINAL TRUE CARBON")).toBe("ORIGINAL TRUE CARBON");
  });

  it("builds case-insensitive keys that keep letters with diacritics", () => {
    expect(modelKey("Tibhar", "FÉLIX LEBRUN OFF-")).toBe("tibhar|félix lebrun off-");
    expect(modelKey("Tibhar", "Félix  Lebrun  OFF-")).toBe("tibhar|félix lebrun off-");
    expect(modelKey("Tibhar", "SZÖCS SIGNATURE 1")).toBe("tibhar|szöcs signature 1");
    expect(modelKey("Butterfly", "Viscaria")).not.toBe(modelKey("JOOLA", "Viscaria"));
    expect(modelKey("Tibhar", "ALEXIS LEBRUN ALL+")).not.toBe(modelKey("Tibhar", "ALEXIS LEBRUN ALL"));
  });
});
