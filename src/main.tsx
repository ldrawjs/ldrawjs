import { render } from "@solidjs/web";

import { loadLibrary } from "./core";
import { App } from "./ui/App";
import { strings } from "./ui/strings";
import "./ui/styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

try {
  // Small files (the settings and the colour table); everything else loads on demand.
  const library = await loadLibrary();
  render(() => <App library={library} />, root);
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
