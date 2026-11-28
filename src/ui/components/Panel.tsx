import type { ParentComponent } from "solid-js";

/**
 * The body every docked panel shares. Its name is on its tab, not here.
 *
 * The body normally pads and scrolls its content. With `fill`, the content
 * gets the whole body and arranges its own scrolling.
 */
export const Panel: ParentComponent<{ title: string; fill?: boolean }> = (props) => (
  <section class="panel" aria-label={props.title}>
    <div class={["panel-body", { fill: props.fill === true }]}>{props.children}</div>
  </section>
);
