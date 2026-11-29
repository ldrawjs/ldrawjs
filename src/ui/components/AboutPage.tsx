import { For, type Component } from "solid-js";

import { ABOUT_LINKS, APP_VERSION } from "../about";
import { Dialog } from "./Dialog";
import { strings } from "../strings";

/** The about page: what the app is, which version this is, and whose work it stands on. */
export const AboutPage: Component<{ onClose: () => void }> = (props) => {
  const t = strings.about;
  const links = [
    { label: t.links.source, url: ABOUT_LINKS.source },
    { label: t.links.issues, url: ABOUT_LINKS.issues },
    { label: t.links.ldraw, url: ABOUT_LINKS.ldraw },
  ];

  return (
    <Dialog class="about" title={t.title} onClose={() => props.onClose()}>
      <div class="about-body">
        <h2 class="about-name">{strings.appName}</h2>
        <p class="about-version">
          {t.version} {APP_VERSION}
        </p>
        <p>{t.description}</p>
        <p>{t.privacy}</p>
        <ul class="about-links">
          <For each={links}>
            {(link) => (
              <li>
                {/* The app has only the one page: a link must not take its place, and the model with it. */}
                <a href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              </li>
            )}
          </For>
        </ul>
        <p class="about-legal">{t.license}</p>
        <p class="about-legal">{t.independent}</p>
        <p class="about-legal">{t.builtWith}</p>
      </div>
    </Dialog>
  );
};
