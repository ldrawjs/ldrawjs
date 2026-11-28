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
