import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

// The parts library is not served from here: `public/config.json` says where
// it is hosted, and the app fetches it from there in development too.
export default defineConfig({
  // Relative addresses in the built page, so that it works wherever it is
  // served from: at the root of a domain, or in a folder as on GitHub Pages.
  base: "./",
  plugins: [solid()],
  server: { port: 5173, strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // The library that draws the 3D view is most of what the app downloads, and it changes
          // only when it is upgraded. In a file of its own it keeps its name from one release of
          // the app to the next, so a browser that has it does not fetch it again.
          groups: [{ name: "three", test: /node_modules[\\/]three[\\/]/ }],
        },
      },
    },
    // That file is expected to be large; the limit is there to catch the app's own code growing.
    chunkSizeWarningLimit: 1000,
  },
  test: {
    // The core layer must run without a browser; so do the tests.
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Solid ships a non-reactive build for servers and picks it under Node.
    // Tests exercise reactivity, so they need the browser build.
    server: { deps: { inline: [/solid-js/, /@solidjs\//] } },
  },
  ssr: { resolve: { conditions: ["browser", "development"] } },
});
