// Only the one field is taken; the bundler leaves the rest of the file out.
import { version } from "../../package.json";

/**
 * The version of the app. `package.json` is the one place it is written, so
 * what the about page shows cannot drift from what was released.
 */
export const APP_VERSION: string = version;

/** Where the about page sends people. */
export const ABOUT_LINKS = {
  source: "https://github.com/ldrawjs/ldrawjs",
  issues: "https://github.com/ldrawjs/ldrawjs/issues",
  ldraw: "https://www.ldraw.org",
} as const;
