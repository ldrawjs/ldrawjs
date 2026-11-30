<p align="center">
  <img src="./ldrawjs.svg" width="100" alt="">
</p>

<h1 align="center">ldrawjs</h1>

<p align="center">
  A brick model editor that runs in the browser, built on the open
  <a href="https://www.ldraw.org">LDraw</a> parts library.<br>
  Nothing to install, no account, no server: open the page and build.
</p>

<p align="center">
  <a href="https://github.com/ldrawjs/ldrawjs/actions/workflows/pages.yml"><img src="https://github.com/ldrawjs/ldrawjs/actions/workflows/pages.yml/badge.svg" alt="Build"></a>
  <a href="https://github.com/ldrawjs/ldrawjs/releases"><img src="https://img.shields.io/github/v/release/ldrawjs/ldrawjs?label=release" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-blue" alt="MIT licence"></a>
</p>

<p align="center">
  <b><a href="https://ldrawjs.github.io/ldrawjs/">Open the editor</a></b>
  ·
  <a href="#features">Features</a>
  ·
  <a href="#controls">Controls</a>
  ·
  <a href="#what-it-does-not-do-yet">Limits</a>
  ·
  <a href="#development">Development</a>
  ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <a href="https://ldrawjs.github.io/ldrawjs/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
      <img src="docs/screenshot-light.png" alt="The editor with its example car: the parts catalog at the left, the 3D view in the middle, and the colours, the model list and the properties at the right">
    </picture>
  </a>
</p>

The editor opens with a small example car, so there is something to turn
around and take apart straight away.

The project is young. It can already build, colour, save and reopen models,
show them a building step at a time and make pictures of them;
[what it cannot do yet](#what-it-does-not-do-yet) is listed further down, and
the list is not short.

## Features

### Building

- **Parts catalog.** Search some 24,000 parts by id, by words in the name
  ("brick 2x4" and "brick 2 x 4" both work) or by keyword, and filter by
  category. Printed parts, stickers and aliases are hidden until asked for.
- **Drag to place.** Drag a part out of the catalog into the 3D view and let
  go. The part is shown where it would land for as long as it is carried.
- **Parts go onto studs.** Over another part the carried one is held against
  the face under the cursor, on top, on a side or underneath, and pulled onto
  the nearest studs there that are free. It stays on them until the cursor
  has clearly moved away.
- **Parts turn to fit.** A part that does not fit the way it is held is
  turned until it does: an upright brick held against a stud on the side of
  another is laid on its back, and a brick dragged onto one that lies at an
  angle swivels to sit on all its studs. The same goes for a part already in
  the model that is dragged.
- **A grid everywhere else.** Away from studs a part lands on the grid, on
  top of whatever is under it, the way round of the part it is held over.
  **Edit → Snap** sets how fine the grid is, from a whole stud down to a
  single LDraw unit, and has **Snap to Studs** to turn the pull of the studs
  off.
- **Colours.** The LDraw palette of 320 colours, grouped and searchable. A
  click paints the selected parts.

### Editing

- **Select and change.** Select with a click or a dragged rectangle; drag
  parts around, turn, tip, duplicate, delete. Everything can be undone. A
  part that is dragged goes whole steps of the grid from where it was, so one
  that was put off the grid on purpose stays as far off it.
- **Moving by hand.** A selected part has three arrows and three squares at
  its middle. An arrow moves the selection along that axis and no other; a
  square moves it in the plane of two. Across the floor they go by the snap
  step, up and down by **Edit → Height Step**: a brick, a plate, half a
  plate, or one unit. The `W` `S` keys go by the same.
- **Turning by hand.** A second click on a selected part swaps the arrows
  for three rings, one for each axis. Dragging a ring turns the selection
  about that axis by any angle, or with Shift held in steps of
  **Edit → Rotation Step**, from 5° to 90°. While the rings are out the parts
  cannot be dragged about; another click brings the arrows back.
- **Groups.** Group parts to keep them together: a click on one selects them
  all. Groups can hold groups, can be named, and are saved in the model file
  the way LeoCAD writes them.
- **Model list.** The model as a tree of groups and parts. Click a group to
  close or open it, double-click to rename it, and use the eye at the end of
  a row to hide or show it.
- **Properties.** Exact position and rotation for the selected part.

### Building steps

- **A model is built in steps**, as its instructions would show it. The
  model is shown as it is at one step, and what is added is added in it.
- **Getting about.** **View → Steps**, the `[` and `]` keys, and the buttons
  that appear over the 3D view once a model has steps go from one step to the
  next.
- **Changing steps.** Steps are made and removed in the same menu, and the
  selected parts moved a step earlier or later.
- **Timeline.** **Window → Timeline** lists the steps with the parts of each;
  a part is dragged onto another step to be added there.
- **In the file.** Steps are saved in the model file as other LDraw tools
  write them.

### Pictures

**File → Export Image** opens a viewer of its own on the model, or on the
selected parts alone, from the side the editor shows it.

- **Light.** Soft studio light with reflections, hard sun, or flat colour,
  and how bright it is.
- **Lamps.** Up to two, each put where it is wanted with sliders for X, Y and
  Z, or none at all.
- **Shadows and edges.** Whether there are shadows and how strong they are,
  and whether the lines along the edges of parts show.
- **Background.** A colour, or nothing at all.
- **Camera.** A choice of lenses from 24 mm to 135 mm, and a blur for what is
  nearer or further than the place the camera is focused on.
- **File.** PNG or JPEG at any size up to 8192 pixels. The picture is what
  the viewer shows.

### Files

- **LDraw models.** Opens and saves `.ldr` and `.mpd`, so models move freely
  between this and other LDraw tools.
- **Nothing is lost on a reload.** A copy of the open model is kept in the
  browser and comes back.

### Interface

- **Menus.** File, Edit, View, Window and Help along the top, as in a desktop
  application, each item with its shortcut beside it. A right click on parts
  in the 3D view, or on their rows in the model list, brings up the same
  editing commands at the cursor.
- **Panels that dock.** The panels sit at the two sides of the 3D view. Fold
  one up or close it with the small buttons on its header, drag its tab onto
  another panel to join them as tabs or beside it to split them again, and
  drag the borders to resize. The **Window** menu shows and hides each kind
  of panel.
- **Fourteen languages.** English, Deutsch, Español, Français, Italiano,
  Nederlands, Polski, Português (Brasil), Русский, עברית, العربية, 日本語,
  한국어 and 简体中文. The app starts in the first of the browser's languages
  that it has, or in English; **Help → Language** changes it. In Hebrew and
  Arabic the interface runs from right to left. The names of parts and
  colours come from the LDraw library and stay in English.
- **Light and dark.** The app follows the system's colour scheme;
  **View → Color Mode** sets it to light or dark instead.
- **Floor grid.** The **View** menu shows or hides the grid of the 3D view
  and sets how far it reaches (32 to 256 studs), how close its lines are
  (from every half stud to every eight) and its colour: the one that goes
  with light or dark, a named one, or any other from the browser's colour
  picker. A grid larger than 64 studs gives that much more room to build on.
- **Settings are remembered.** The language, the colour mode, the grid, the
  layout of the panels and the settings of the image exporter are kept by
  the browser.
- **Help inside the app.** **Help → Keyboard and Mouse** shows every control,
  and **Help → About** says which version is running.

## Controls

### Mouse

| | |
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

### Keyboard

| | |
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
the left hand, whatever is printed on them.

**Help → Keyboard and Mouse** shows all of this inside the app, on three
tabs: the keyboard, the mouse, and the rest of the interface.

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
- **No touch support** for editing; a finger only moves the camera.
- **No sub-models or instructions.** An `.mpd` file with sub-models opens as
  one flat model, the steps inside its sub-models lost. To protect the
  original, such a file is never saved over itself. Steps are for looking at
  and building in: there are no pictures of them, no parts lists, and a part
  cannot be taken away again at a later step.
- **No Studio `.io` files.** Export the model as LDraw first. The `.ldr`
  that Studio writes in its own dialect (lines of type 11) does open.
- **Turning from the keyboard and the Edit menu is in quarter turns only.**
  Other angles come from the rings, or can be typed in the properties panel.
  The arrows and rings follow the axes of the model, not those of a part that
  has been turned.
- **Pictures are drawn, not ray-traced.** The exporter lights the model as a
  game would: there are reflections of a room and shadows from two lamps, but
  see-through parts do not bend light and parts do not reflect each other.
  Depth of field is a blur laid over the finished drawing: a blurred part far
  from the camera keeps a sharp outline against the background, and the
  shadow on the ground is never blurred.
- **Large models are untested.** A grid of 2,000 identical bricks runs
  smoothly; models with many different parts have not been measured.

## Browser support

A current desktop browser is all that is needed. Two things depend on which:

| | Where the browser has it | Everywhere else |
|---|---|---|
| **The 3D view** | WebGPU | WebGL 2. Add `?renderer=webgl` to the address to force it. |
| **Saving** | Straight back to the opened file, through the File System Access API (Chrome, Edge) | Files are opened through a file chooser and saved by downloading. |

## How it is put together

The app is static files: TypeScript, [Solid](https://www.solidjs.com) for the
interface, [three.js](https://threejs.org) for the 3D view, built with
[Vite](https://vite.dev). It has no server-side code, and a model never
leaves the user's own browser.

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

### The parts library

The parts themselves are not in this repository. The app fetches them from
wherever `public/config.json` points:

```json
{
  "libraryUrl": "https://ldrawjs.github.io/ldrawjs-db/",
  "defaultModel": "models/car.ldr"
}
```

| | |
|---|---|
| `libraryUrl` | Where the library is. It holds one GLB file, one thumbnail and one list of connectors per part, a catalog and the colour table. To run against another copy, change the address. |
| `defaultModel` | The model shown on a first visit, when there is nothing of the user's own to bring back. Leave it out to start with an empty model. |

The library is generated from the official LDraw library by the tools in
[ldrawjs-utils](https://github.com/ldrawjs/ldrawjs-utils) and published from
[ldrawjs-db](https://github.com/ldrawjs/ldrawjs-db), where its formats are
specified.

## Development

Requires Node.js 22.12 or later; 20.19 and later 20.x releases also work. The
automated build uses 24.

```sh
git clone https://github.com/ldrawjs/ldrawjs.git
cd ldrawjs
npm install
npm run dev
```

| Command | |
|---|---|
| `npm run dev` | Development server at <http://localhost:5173>. |
| `npm test` | Unit tests. |
| `npm run typecheck` | Type-check without building. |
| `npm run build` | Type-check, then build into `dist/`. |
| `npm run preview` | Serve the built app locally. |

No parts need to be downloaded to work on the editor: the development server
uses the published library.

Every push and pull request is type-checked, tested and built.

### Releases

The site is published when a release is made, not on every push.
[release-please](https://github.com/googleapis/release-please) reads the
commits that reach `main` and keeps one pull request open that raises the
version and writes [`CHANGELOG.md`](CHANGELOG.md); merging that pull request
tags the release and publishes it to GitHub Pages. **Help → About** in the
app shows the version that is running. See
[`.github/workflows/pages.yml`](.github/workflows/pages.yml).

## Contributing

Bug reports, ideas and pull requests are welcome.

- [CONTRIBUTING.md](CONTRIBUTING.md): how the code is organised and what a
  change is expected to come with.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md): how people here treat each other.
- [SECURITY.md](SECURITY.md): how to report a security problem privately.
- [Issues](https://github.com/ldrawjs/ldrawjs/issues): bugs and proposals.
  For a bug, a model file that shows the problem is worth more than a
  description of one.

## Credits and licence

The code in this repository is released under the [MIT licence](LICENSE).

| What the app uses | From | Licence |
|---|---|---|
| Part shapes, names and colours | The [LDraw parts library](https://library.ldraw.org), the work of the LDraw community | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Where parts join | The [LDCad Shadow Library](https://github.com/RolandMelkert/LDCadShadowLibrary) by Roland Melkert and its contributors, with a few additions made in [ldrawjs-utils](https://github.com/ldrawjs/ldrawjs-utils) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| The example car, `public/models/car.ldr` | The sample model that ships with the LDraw library, by James Jessiman, included unchanged | |

Every converted part file carries its author and licence. The app loads the
connection data from the parts library and does not contain it.

LDraw™ is a trademark owned and licensed by the Jessiman Estate.

This is an independent, community project. It is not affiliated with,
sponsored by or endorsed by any toy manufacturer.

Built with [three.js](https://threejs.org), [Solid](https://www.solidjs.com)
and [Vite](https://vite.dev).
