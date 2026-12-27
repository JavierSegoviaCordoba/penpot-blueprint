# Working on Penpot Blueprint

A Penpot plugin, and an extension of [penpot-cli](https://github.com/JavierSegoviaCordoba/penpot-cli), that save what every layer of a design means. To
**use** them in a design, read the skill [`penpot-blueprint`](skills/penpot-blueprint/SKILL.md); this page is for changing them.

## Build and test

It needs Node 22.12 or later.

```sh
npm install
npm run check    # format, types and tests
npm run format
npm run build    # the window, the plugin, and penpot-cli.js, into dist/
npm run serve    # http://localhost:4401/manifest.json, for Penpot and for `penpot-cli extension add`
```

After a build, `penpot-cli extension update blueprint` brings the new extension: it keeps a copy.

## Structure

| Folder               |                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| `src/format`         | The JSON, as [zod](https://zod.dev) schemas: what can be said, and how it is saved                |
| `src/model`          | What a copy inherits, the keys, the pieces of a text. No Penpot and no window: it is tested alone |
| `src/model/problems` | What is left to fix, a file for each kind                                                         |
| `src/plugin`         | What runs inside Penpot. It reads and writes, and decides nothing                                 |
| `src/ui`             | The window. A row for each part, in `src/ui/layer/parts`                                          |
| `src/cli`            | The extension: its commands, and the same rules as the window                                     |
| `test`               | Tests, with invented files made in `test/files.ts`                                                |

## A new thing that a layer can say

1. Its schema, in `src/format`, and its line in `partSchemas` of `src/format/layer.ts`.
2. Its row, in `src/ui/layer/parts`, and its line in `src/ui/layer/parts.ts`.
3. What is wrong when it is badly said, in `src/model/problems`.
4. Tests, [docs/format.md](docs/format.md), the table of the [README](README.md), the [skill](skills/penpot-blueprint/SKILL.md) and the [changelog](CHANGELOG.md).

`penpot-cli blueprint set` takes it without more code. What reads the data, as a code generator, has to learn it too.

## Rules

1. **The data is a public format.** Other programs read it. Do not change what a value means; a part that is not known is told, never guessed.
2. **Nothing is lost.** An `autoFix` has one right answer; anything else is a proposal, and a person chooses.
3. **The window and the extension say the same**: a rule is in `src/model`, and not in one of them.
4. **What Penpot already says is not asked again**, as a click that the prototype decides.
5. Small files, one thing in each. No name, id or text of a real design: examples and test data are invented.
6. Everything in English, with LF at the end of the lines.
