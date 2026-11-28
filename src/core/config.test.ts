import { describe, expect, it } from "vitest";

import { libraryUrls, parseConfig } from "./config";

describe("parseConfig", () => {
  it("accepts a library address and makes it end with a slash", () => {
    expect(parseConfig({ libraryUrl: "/library" })).toEqual({ libraryUrl: "/library/" });
    expect(parseConfig({ libraryUrl: " https://cdn.example/lib/ " })).toEqual({
      libraryUrl: "https://cdn.example/lib/",
    });
  });

  it("rejects a file that does not say where the library is", () => {
    expect(() => parseConfig(null)).toThrow(/object/);
    expect(() => parseConfig([])).toThrow(/libraryUrl/);
    expect(() => parseConfig({})).toThrow(/libraryUrl/);
    expect(() => parseConfig({ libraryUrl: "  " })).toThrow(/libraryUrl/);
    expect(() => parseConfig({ libraryUrl: 5 })).toThrow(/libraryUrl/);
  });
});

describe("libraryUrls", () => {
  const urls = libraryUrls(parseConfig({ libraryUrl: "https://cdn.example/lib" }));

  it("points at the data files", () => {
    expect(urls.catalog).toBe("https://cdn.example/lib/catalog.json");
    expect(urls.colors).toBe("https://cdn.example/lib/colors.json");
  });

  it("builds part and thumbnail addresses from a part id", () => {
    expect(urls.part("3001")).toBe("https://cdn.example/lib/parts/3001.glb");
    expect(urls.thumbnail("3626bp01")).toBe("https://cdn.example/lib/thumbnails/3626bp01.png");
  });

  it("keeps an unusual id from escaping its folder", () => {
    expect(urls.part("../secret")).toBe("https://cdn.example/lib/parts/..%2Fsecret.glb");
  });
});
