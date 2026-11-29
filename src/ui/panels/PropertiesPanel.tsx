import { createMemo, Match, Show, Switch, useContext, type Component } from "solid-js";

import { anglesOf, rotationOf, type Angles, type PartInstance, type Vec3 } from "../../core";
import { EmptyState } from "../components/EmptyState";
import { NumberField } from "../components/NumberField";
import { Panel } from "../components/Panel";
import { EditorContext } from "../editor";
import { strings } from "../strings";
import { swatchFill } from "../swatch";

const t = strings.properties;
const AXES = ["x", "y", "z"] as const;

/** A colour chip with the colour's name and code. */
const ColorLine: Component<{ code: number }> = (props) => {
  const editor = useContext(EditorContext);
  const color = () => editor.library.colors.resolve(props.code);
  return (
    <span class="property-color">
      <span class="swatch" style={{ "--swatch": swatchFill(color()) }} />
      <span dir="ltr">
        {color().name} ({color().code})
      </span>
    </span>
  );
};

/** Everything about the one selected part, with its position and rotation open to editing. */
const PartProperties: Component<{ part: PartInstance }> = (props) => {
  const editor = useContext(EditorContext);
  const angles = createMemo(() => anglesOf(props.part.rotation));

  const setCoordinate = (axis: number, value: number) => {
    const position = [...props.part.position] as [number, number, number];
    position[axis] = value;
    editor.setPosition(position as Vec3);
  };
  const setAngle = (current: Angles, axis: (typeof AXES)[number], value: number) =>
    editor.setRotation(rotationOf({ ...current, [axis]: value }));

  return (
    <>
      <h3 class="property-heading" dir="ltr">
        {props.part.part}
        <span>{editor.describePart(props.part.part)}</span>
      </h3>
      <ColorLine code={props.part.color} />

      <fieldset class="property-group">
        <legend>
          {t.position} ({t.positionUnit})
        </legend>
        <div class="number-fields">
          <NumberField
            label="X"
            description={`${t.position} X`}
            value={props.part.position[0]}
            step={editor.snapStep()}
            onCommit={(value) => setCoordinate(0, value)}
          />
          <NumberField
            label="Y"
            description={`${t.position} Y`}
            value={props.part.position[1]}
            step={8}
            onCommit={(value) => setCoordinate(1, value)}
          />
          <NumberField
            label="Z"
            description={`${t.position} Z`}
            value={props.part.position[2]}
            step={editor.snapStep()}
            onCommit={(value) => setCoordinate(2, value)}
          />
        </div>
      </fieldset>

      <fieldset class="property-group">
        <legend>
          {t.rotation} ({t.rotationUnit})
        </legend>
        <Show when={angles()} fallback={<EmptyState text={t.notARotation} />}>
          {(current) => (
            <div class="number-fields">
              <NumberField
                label="X"
                description={`${t.rotation} X`}
                value={current().x}
                step={90}
                onCommit={(value) => setAngle(current(), "x", value)}
              />
              <NumberField
                label="Y"
                description={`${t.rotation} Y`}
                value={current().y}
                step={90}
                onCommit={(value) => setAngle(current(), "y", value)}
              />
              <NumberField
                label="Z"
                description={`${t.rotation} Z`}
                value={current().z}
                step={90}
                onCommit={(value) => setAngle(current(), "z", value)}
              />
            </div>
          )}
        </Show>
      </fieldset>
    </>
  );
};

export const PropertiesPanel: Component = () => {
  const editor = useContext(EditorContext);
  const chosen = createMemo(() => editor.parts().filter((part) => editor.selection().has(part.id)));
  /** The colour every selected part has, or null if they differ. */
  const sharedColor = createMemo(() => {
    const [first, ...rest] = chosen();
    return first && rest.every((part) => part.color === first.color) ? first.color : null;
  });

  return (
    <Panel title={t.title}>
      <Switch>
        <Match when={chosen().length === 1}>
          <PartProperties part={chosen()[0]!} />
        </Match>
        <Match when={chosen().length > 1}>
          <h3 class="property-heading">
            {chosen().length} {t.selectedMany}
          </h3>
          <dl class="property-list">
            <dt>{t.color}</dt>
            <dd>
              <Show when={sharedColor() !== null} fallback={t.mixed}>
                <ColorLine code={sharedColor()!} />
              </Show>
            </dd>
          </dl>
        </Match>
        <Match when={chosen().length === 0}>
          <dl class="property-list">
            <dt>{t.name}</dt>
            <dd dir="auto">{editor.modelName()}</dd>
            <dt>{t.parts}</dt>
            <dd>{editor.partCount()}</dd>
            <Show when={editor.hidden().size > 0}>
              <dt>{t.hidden}</dt>
              <dd>{editor.hidden().size}</dd>
            </Show>
          </dl>
          <EmptyState text={t.nothingSelected} />
        </Match>
      </Switch>
    </Panel>
  );
};
