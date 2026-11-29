<p align="center">
  <img src="./ldrawjs.svg" width="100">
</p>

# ldrawjs

A brick model editor that runs in the browser, built on the open
[LDraw](https://www.ldraw.org) parts library. Nothing to install, no account,
no server: open the page and build.

**Try it: <https://ldrawjs.github.io/ldrawjs/>**

It opens with a small example car, so there is something to turn around and
take apart straight away.

The project is young. It can already build, colour, save and reopen models;
the list of what it cannot do yet is further down, and it is not short.

## What it does

- **Parts catalog.** Search some 24,000 parts by id, by words in the name
  ("brick 2x4" and "brick 2 x 4" both work) or by keyword, and filter by
  category. Printed parts, stickers and aliases are hidden until asked for.
- **Building.** Drag a part out of the catalog into the 3D view and let go
  to place it. Over other parts it goes onto their studs: it is held against
  the face under the cursor, on top of a part, on its side or underneath, and
  pulled onto the nearest studs there that are free, and it stays on them
  until the cursor has clearly moved away. A part that does not fit the way
  it is held is turned until it does: an upright brick held against a stud
  on the side of another is laid on its back, and a brick dragged onto one
  that lies at an angle swivels to sit on all its studs. The same goes for a
  part already in the model that is dragged. Elsewhere a part lands on the
  grid, on top of whatever is under it; a part out of the catalog takes the
  way round of the part it is held over. **Edit → Snap** sets how fine the
  grid is, from a whole stud down to a single LDraw unit, and has **Snap to
  Studs** to turn the pull of the studs off.
- **Editing.** Drag parts around, select with a click or a dragged rectangle,
  turn, tip, duplicate, delete. Everything can be undone. A part that is
  dragged goes whole steps of the grid from where it was, so one that was put
  off the grid on purpose stays as far off it.
- **Moving by hand.** A selected part has three arrows and three squares at
  its middle. Dragging an arrow moves the selection along that axis and no
  other; dragging a square moves it in the plane of two. Across the floor
  they go by the snap step, up and down by **Edit → Height Step**: a brick,
  a plate, half a plate, or one unit. The `W` `S` keys go by the same.
- **Turning by hand.** A second click on a selected part swaps the arrows
  for three rings, one for each axis; dragging a ring turns the selection
  about that axis, by any angle, or with Shift held in steps of **Edit →
  Rotation Step**, from 5° to 90°. While the rings are out the parts cannot
  be dragged about, and another click brings the arrows back.
- **Building steps.** A model can be built in steps, as its instructions
  would show it. **View → Steps**, the `[` and `]` keys, and the buttons that
  appear over the 3D view once a model has steps go from one step to the
  next; the model is shown as it is at that step, and what is added is added
  in it. Steps are made and removed there too, and the selected parts moved
  a step earlier or later. **Window → Timeline** lists the steps with the
  parts of each; a part is dragged onto another step to be added there. Steps
  are saved in the model file as other LDraw tools write them.
- **Groups.** Group parts to keep them together: a click on one selects them
  all. Groups can hold groups, can be named, and are saved in the model file
  the way LeoCAD writes them.
- **Menus.** File, Edit, View, Window and Help along the top, as in a desktop
  application, each item with its shortcut beside it. A right click on parts
  in the 3D view, or on their rows in the model list, brings up the same
  editing commands at the cursor. **Help → About** says which version is
  running.
- **Languages.** English, Deutsch, Español, Français, Italiano, Nederlands,
  Polski, Português (Brasil), Русский, עברית, العربية, 日本語, 한국어 and
  简体中文. The app starts in the first of the browser's languages that it
  has, or in English; **Help → Language** changes it, and the browser
  remembers the choice. In Hebrew and Arabic the interface runs from right to
  left. The names of parts and colours come from the LDraw library and stay
  in English.
- **Light and dark.** The app follows the system's colour scheme. The
  **View → Color Mode** sets it to light or dark instead, and the browser
  remembers the choice.
- **Floor grid.** The **View** menu shows or hides the grid of the 3D view
  and sets how far it reaches (32 to 256 studs), how close its lines are (from
  every half stud to every eight) and its colour: the one that goes with light
  or dark, a named one, or any other from the browser's colour picker. A grid
  larger than 64 studs gives that much more room to build on. The browser
  remembers the settings.
- **Pictures.** **File → Export Image** opens a viewer of its own on the
  model, or on the selected parts alone, from the side the editor shows it.
  There the light is chosen (soft studio light with reflections, hard sun, or
  flat colour) and how bright it is; up to two lamps are turned on, each put
  where it is wanted with sliders for X, Y and Z, or none at all; and it is
  set whether there are shadows and how strong they are, whether the lines
  along the edges of parts
  show, and what is behind the model: a colour, or nothing at all. The camera
  has a choice of lenses, from 24 mm to 135 mm, and can blur what is nearer
  or further than the place it is focused on. The picture is saved as PNG or JPEG
  at any size up to 8192 pixels, and is what the viewer shows. The browser
  remembers the settings.
- **Colours.** The LDraw palette of 320 colours, grouped and searchable. A
  click paints the selected parts.
- **Files.** Opens and saves LDraw models (`.ldr`, `.mpd`), so models move
  freely between this and other LDraw tools. A copy of the open model is kept
  in the browser and comes back after a reload.
- **Panels that dock.** The panels sit at the two sides of the 3D view.
  Fold one up or close it with the small buttons on its header, drag its tab
  onto another panel to join them as tabs or beside it to split them again,
  and drag the borders to resize. The **Window** menu shows and hides each
  kind of panel. The layout is remembered by the browser.
- **Model list and properties.** The model as a tree of groups and parts.
  Click a group to close or open it, double-click to rename it, and use the
  eye at the end of a row to hide or show it. Exact position and rotation for
  the selected part.

## Controls

| Mouse | |
|---|---|
| Drag a part from the catalog | Place it in the model where it is let go. |
| Left click | Select a part. Shift adds or removes. |
| Left click on a selected part | Swap the arrows that move the selection for the rings that turn it, or back. |
| Left drag on a part | Move it, along with the rest of the selection. Not while the rings are out. |
| Left drag on an arrow or a square | Move the selection along that axis, or in that plane. |
| Left drag on a ring | Turn the selection about that ring's axis. With Shift, in steps. |
| Left drag on empty space | Select with a rectangle. |
| Right click | Open the menu for the selection, or for the part under the cursor. |
| Right drag | Turn the camera. |
| Middle drag, or Shift + right drag | Slide the camera. |
| Wheel | Zoom towards the cursor. |
| Alt + left drag | Turn the camera (for trackpads). |

| Keyboard | |
|---|---|
| `←` `→` | Turn a quarter turn, the selection or the part being placed. |
| `↑` `↓` | Tip a quarter turn. |
| `A` `D` | Move the selection one snap step to the left or right, as seen on screen, along whichever axis of the floor runs most nearly across it. Turn the view to move along the other. |
| `W` `S`, or `PageUp` `PageDown` | Move the selection up or down one height step. |
| `W` `A` `S` `D`, nothing selected | Move the floor, and the model with it, the same way: `A` `D` to the left or right along that axis, `W` `S` up or down. |
| `Ctrl/Cmd + Z`, with `Shift` | Undo, redo. |
| `Ctrl/Cmd + D` | Duplicate. |
| `Ctrl/Cmd + G`, with `Shift` | Group, ungroup. |
| `Ctrl/Cmd + A` | Select everything. |
| `Ctrl/Cmd + O`, `Ctrl/Cmd + S` | Open, save. With `Shift`, save as. |
| `Ctrl/Cmd + E` | Export an image of the model. |
| `[` `]`, with `Shift` | Go to the previous or the next building step; to the first or the last. |
| `Delete` | Delete the selection. |
| `Esc` | Cancel a drag, put the rings away, or clear the selection. |
| `F1` | Show the help page, or close it. |

Shortcuts with `Ctrl/Cmd` go by the letter on the key, on any keyboard: `Z`
is undo wherever `Z` is. On a keyboard without Latin letters they go by where
the key is. `W` `A` `S` `D` always go by where the keys are: the four under
the left hand, whatever is printed on them. **Help → Keyboard and
Mouse** shows all of this inside the app, on three tabs: the keyboard, the
mouse, and the rest of the interface.

## What it does not do yet

- **Only studs connect, and there are no collision checks.** A part goes onto
  free studs on the face it is held over, whatever else is in the way: a
  bracket dropped in the middle of a plate has its hanging plate inside the
  plate. Pins, axles, clips and hinges do not connect at all, and a part that
  has no connection data lands by its box and the grid. The arrows, the keys
  and the properties panel move a part exactly as far as they are told, with
  no pull from studs.
- **Placing needs a mouse or a pen.** Parts are dragged out of the catalog;
  there is no way to place one from the keyboard or with a finger.
- **Pictures are drawn, not ray-traced.** The exporter lights the model as a
  game would: there are reflections of a room and shadows from two lamps, but
  see-through parts do not bend light and parts do not reflect each other.
  Depth of field is a blur laid over the finished drawing: a blurred part far
  from the camera keeps a sharp outline against the background, and the
  shadow on the ground is never blurred.
- **No sub-models or instructions.** An `.mpd` file with sub-models opens as
  one flat model, the steps inside its sub-models lost. To protect the
  original, such a file is never saved over itself. Steps are for looking at
  and building in: there are no pictures of them, no parts lists, and a part
  cannot be taken away again at a later step.
- **No Studio `.io` files.** Export the model as LDraw first. The `.ldr`
  that Studio writes in its own dialect (lines of type 11) does open.
- **No touch support** for editing; a finger only moves the camera.
- **Turning from the keyboard and the Edit menu is in quarter turns only.** Other
  angles come from the rings, or can be typed in the properties panel. The
  arrows and rings follow the axes of the model, not those of a part that
  has been turned.
- **Large models are untested.** A grid of 2,000 identical bricks runs
  smoothly; models with many different parts have not been measured.

## Browser support

The 3D view uses WebGPU where the browser has it and falls back to WebGL 2
where it does not. Add `?renderer=webgl` to the address to force WebGL 2.

Saving straight back to the opened file needs the File System Access API
(Chrome, Edge). Other browsers open files through a file chooser and save by
downloading.

## How it is put together

The app is static files. It has no server-side code and stores nothing
anywhere but the user's own browser.

```
src/
├── core/        The model: parts, selection, undo, LDraw files, catalog, colours.
│                Plain TypeScript. No DOM, no UI framework, no 3D library.
├── viewport/    The 3D view, on three.js. Follows the model and reports what
│                the user does in it; it never changes the model itself.
└── ui/          The panels, menus and shortcuts, in Solid.
```

Dependencies point one way only: `ui` may use `viewport` and `core`,
`viewport` may use `core`, and `core` uses nothing. That is what lets the
whole model layer be tested without a browser.

The parts themselves are not in this repository. The app fetches them from
wherever `public/config.json` points:

```json
{
  "libraryUrl": "https://ldrawjs.github.io/ldrawjs-db/",
  "defaultModel": "models/car.ldr"
}
```

`defaultModel` is the model shown on a first visit, when there is nothing of
the user's own to bring back. Leave it out to start with an empty model.

That library holds one GLB file and one thumbnail per part, a catalog and
the colour table. It is generated from the official LDraw library by the
tools in [ldrawjs-utils](https://github.com/ldrawjs/ldrawjs-utils) and
published from [ldrawjs-db](https://github.com/ldrawjs/ldrawjs-db). To run
against another copy, change the address.

## Development

Requires Node.js 22.12 or later; 20.19 and later 20.x releases also work. The
automated build uses 24.

```sh
npm install
npm run dev        # development server at http://localhost:5173
npm test           # unit tests
npm run build      # type-check, then build into dist/
npm run preview    # serve the built app locally
```

Every push and pull request is type-checked, tested and built.

The site is published when a release is made, not on every push.
[release-please](https://github.com/googleapis/release-please) reads the
commits that reach `main` and keeps one pull request open that raises the
version and writes `CHANGELOG.md`; merging that pull request tags the release
and publishes it to GitHub Pages. **Help → About** in the app shows the
version that is running. See
[`.github/workflows/pages.yml`](.github/workflows/pages.yml).

See [CONTRIBUTING.md](CONTRIBUTING.md) for how the code is organised and
what a change is expected to come with.

## Credits and licence

The code in this repository is released under the [MIT licence](LICENSE).

The part shapes, names and colours come from the
[LDraw parts library](https://library.ldraw.org), the work of the LDraw
community, which is licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Every converted
part file carries its author and licence. LDraw™ is a trademark owned and
licensed by the Jessiman Estate.

Where parts join comes from the
[LDCad Shadow Library](https://github.com/RolandMelkert/LDCadShadowLibrary),
by Roland Melkert and its contributors, with a few additions made in
[ldrawjs-utils](https://github.com/ldrawjs/ldrawjs-utils), which is licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The app
loads that data from the parts library and does not contain it.

This is an independent, community project. It is not affiliated with,
sponsored by or endorsed by any toy manufacturer.

The example car, `public/models/car.ldr`, is the sample model that ships with
the LDraw library, by James Jessiman, included unchanged.

Built with [three.js](https://threejs.org), [Solid](https://www.solidjs.com)
and [Vite](https://vite.dev).
