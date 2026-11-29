# Contributing

Thank you for wanting to help. This page says how to get the project running,
how the code is organised, and what a change is expected to come with.

## Before you start

- **For a bug**, open an issue that says what you did, what you expected and
  what happened instead. A model file that shows the problem is worth more
  than a description of one.
- **For a feature**, open an issue before writing much code. The project has
  a deliberate scope (see "What it does not do yet" in the
  [README](README.md)), and it is cheaper to agree on an approach first than
  to rework a finished change.
- **For a small fix**, a pull request on its own is fine.

## Getting set up

You need Node.js 22.12 or later (20.19 and later 20.x releases also work).

```sh
git clone https://github.com/ldrawjs/ldrawjs.git
cd ldrawjs
npm install
npm run dev
```

The development server runs at <http://localhost:5173>. The parts library is
fetched from the address in `public/config.json`, so no parts need to be
downloaded to work on the editor.

Before sending a change, run what the automated build runs:

```sh
npm test
npm run build
```

## How the code is organised

Three layers, with dependencies in one direction only:

| Folder | What lives there | May import |
|---|---|---|
| `src/core/` | The model: parts, selection, undo history, LDraw files, the catalog, colours, and the arithmetic of editing. | nothing |
| `src/viewport/` | The 3D view: rendering, the camera, finding the part under the cursor, dragging. | `core`, three.js |
| `src/ui/` | Panels, the menus, keyboard shortcuts, file dialogs. | `core`, `viewport`, Solid |

A few rules follow from this, and most review comments come back to them:

- **`core` stays free of the browser.** No DOM, no Solid, no three.js. Its
  tests run under plain Node.
- **The viewport never changes the model.** It reports what the user did
  (clicked this part, dropped at that position, dragged by this much) and the
  editor in `src/ui/editor.ts` decides what that means. A drag is previewed in
  the scene and written to the model once, on release.
- **Parts are never modified in place.** An edit replaces the part and the
  list that holds it. Undo depends on this: a step of history is simply the
  list as it was.
- **The model speaks LDraw.** Positions are in LDraw units with -Y up, as in
  the files. The conversion to the scene's metres and +Y up happens in one
  place, `src/viewport/ldraw-space.ts`.
- **Editing operations return data.** The functions in `src/core/edit.ts`
  work out what should change and return it; applying it is the caller's job.
  This is what keeps them easy to test.

## Conventions

- **TypeScript in strict mode**, including `noUncheckedIndexedAccess`. Avoid
  `any`; where a cast is unavoidable, keep it next to the reason for it.
- **Comments say why.** What the code does should be readable from the code.
  What a reader cannot see is the reason: the constraint, the trap that was
  avoided, the case that looks wrong and is not.
- **Text shown to the user goes in `src/ui/strings/`**, not in components.
  `en.ts` is the table the others are translations of; a new piece of text is
  added to it and to every other table (the type checker and a test both
  refuse a table that is missing one). A translation you cannot write
  yourself may go in as the English text, said so in the pull request.
- **Read text where it is shown.** The table is a store, so `{t.title}` in
  JSX changes when the language does. A text copied into a constant first
  (`const label = t.title`, or a list of labels built when the file loads)
  stays in the language it was copied in.
- **Layout follows the direction of writing.** Use the logical CSS
  properties (`padding-inline-start`, `margin-inline-end`, `text-align:
  start`), never `left` and `right`, so that Hebrew and Arabic come out
  mirrored without further work. Text from the parts library (part names,
  colour names) is marked `dir="ltr"`, a name the user typed `dir="auto"`,
  and the keys of a shortcut `dir="ltr"`.
- **A new language** is a table in `src/ui/strings/` and a line in
  `LANGUAGES` in `src/ui/language.ts`. Tables are fetched when their language
  is chosen, so nothing but that line may import one.
- **A shortcut with Ctrl or ⌘ and a letter is matched by the letter the key
  types** (`event.key`), so that Ctrl+Z is the key with Z on it on a French or
  German keyboard too. Where a keyboard has no Latin letters it goes by the
  position of the key (`event.code`), and so do all other keys: `W` `A` `S`
  `D` are four keys under the left hand, whatever is printed on them.
- **Colours and sizes in CSS come from the variables** at the top of
  `src/ui/styles.css`. Both the light and the dark theme must keep working.
- **This is Solid 2**, which differs from Solid 1 in ways that matter: effects
  take two functions, a signal read does not see a write until the next flush
  (so an update based on the previous value must use the function form of the
  setter), and props must not be destructured. The cheat sheet that ships
  with the package, `node_modules/solid-js/CHEATSHEET.md`, is the quickest
  reference.

## Tests

Logic that can be tested without a browser should be: anything in `core`,
and the pure parts of the other two layers (placement arithmetic, the virtual
list, keyboard mapping). A change to such code is expected to come with tests,
and a bug fix with a test that fails without the fix.

Test names say what the code should do, in plain words, so that a failing
test reads as a broken promise rather than a function name.

What happens in the 3D view and in file dialogs is checked by hand. If your
change touches those, say in the pull request what you tried.

## Commit messages

Commits on `main` are what the next version number and the changelog are made
from, so they follow [Conventional Commits](https://www.conventionalcommits.org):

- `feat: ...` for something a user can now do. Raises the minor version.
- `fix: ...` for something that was wrong and is right now. Raises the patch
  version.
- `feat!: ...`, or a `BREAKING CHANGE:` line in the body, for a change that
  breaks something a user relied on. Below 1.0.0 this raises the minor
  version; from 1.0.0 on, the major.
- `docs:`, `refactor:`, `test:`, `chore:`, `ci:` and the like for changes a
  user does not see. They are not listed in the changelog and do not make a
  release by themselves.

A pull request that is squashed takes its title as the commit message, so the
title follows the same form. The version in `package.json` and `CHANGELOG.md`
are written by the release pull request: do not edit them by hand.

## Pull requests

- Keep a pull request to one subject. Two unrelated fixes are two pull
  requests.
- Describe what changes for the user, and anything a reviewer should look at
  twice.
- Say what you checked, and what you could not check.
- The automated build must pass: tests, type-check and build.

By contributing, you agree that your contribution is released under the
project's [MIT licence](LICENSE).

## Part data

The shapes, names and colours of parts are not in this repository. If a part
looks wrong, is missing or is described badly, the cause is one of:

- the conversion, in [ldrawjs-utils](https://github.com/ldrawjs/ldrawjs-utils);
- the LDraw library itself, which has its own
  [parts tracker](https://library.ldraw.org/tracker).

An issue here is still welcome if you are not sure which.

## Conduct

Everyone taking part is expected to follow the
[code of conduct](CODE_OF_CONDUCT.md).
