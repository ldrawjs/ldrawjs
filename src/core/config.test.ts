import { describe, expect, it } from "vitest";

import { libraryUrls, parseConfig } from "./config";

describe("parseConfig", () => {
  it("accepts a library address and makes it end with a slash", () => {
    expect(parseConfig({ libraryUrl: "/library" })).toEqual({ libraryUrl: "/library/", defaultModel: null });
    expect(parseConfig({ libraryUrl: " https://cdn.example/lib/ " })).toEqual({
      libraryUrl: "https://cdn.example/lib/",
      defaultModel: null,
    });
  });

  it("takes an optional model to open with", () => {
    const config = (defaultModel: unknown) => parseConfig({ libraryUrl: "/library/", defaultModel });
    expect(config("models/car.ldr").defaultModel).toBe("models/car.ldr");
    expect(config(" models/car.ldr ").defaultModel).toBe("models/car.ldr");
    // Leaving it out, or blank, means starting with an empty model.
    expect(config(undefined).defaultModel).toBeNull();
    expect(config(null).defaultModel).toBeNull();
    expect(config("  ").defaultModel).toBeNull();
    expect(() => config(5)).toThrow(/defaultModel/);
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
    expect(urls.connectors("3001")).toBe("https://cdn.example/lib/connectors/3001.json");
  });

  it("keeps an unusual id from escaping its folder", () => {
    expect(urls.part("../secret")).toBe("https://cdn.example/lib/parts/..%2Fsecret.glb");
  });
});
