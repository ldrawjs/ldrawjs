import { render } from "@solidjs/web";

import { loadLibrary } from "./core";
import { App } from "./ui/App";
import { applyColorMode, storedColorMode } from "./ui/color-mode";
import { startLanguage } from "./ui/language";
import { strings } from "./ui/strings";
import "./ui/styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

// Before anything is drawn, so that the app does not start in one mode and jump to another.
applyColorMode(storedColorMode());
// The same goes for the language, and the side of the page that writing starts from. Its text is
// one small file, fetched alongside the library's.
const startingLanguage = startLanguage();

try {
  // Small files (the settings and the colour table); everything else loads on demand.
  const [library, language] = await Promise.all([loadLibrary(), startingLanguage]);
  render(() => <App library={library} language={language} />, root);
} catch (error) {
  console.error(error);
  const reason = error instanceof Error ? error.message : String(error);
  render(
    () => (
      <div class="startup-error">
        <h1>{strings.startup.failed}</h1>
        <pre>{reason}</pre>
      </div>
    ),
    root,
  );
}
