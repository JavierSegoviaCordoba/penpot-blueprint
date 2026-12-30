# Penpot Blueprint

A [Penpot](https://penpot.app) plugin that says what every layer means: which texts are fixed and how
they are translated, where a click goes, what repeats, what each screen is, what a field takes…

A design shows how an app looks. Whoever builds it, a person or a program, has to guess the rest.
Blueprint keeps that rest inside the Penpot file, next to each layer, as JSON that any program can
read and write.

### What a layer can say

|                          |                                                                                                                                                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Text**                 | It is fixed, with a key and its translations, or it is data of the app, a text or a number. Some of its words can be data, or have their own color and weight by token                                                                                           |
| **Space**                | What happens if it is too long: more lines, an ellipsis, smaller letters or only its icon. Every text says it                                                                                                                                                    |
| **Clickable**            | It goes to a screen, does an action, opens a web, leaves the app, or goes to a screen that is not drawn yet                                                                                                                                                      |
| **Screen readers**       | What an arrow or another thing without words is for who can't see it                                                                                                                                                                                             |
| **Screen**               | Its name, its window, how it opens, and the state that it draws, found among the ones of the file; or that the board is not a screen, as a sheet of icons                                                                                                        |
| **Lists**                | A list of data, or it scrolls                                                                                                                                                                                                                                    |
| **Fields**               | What is written in it, its error, and what the keyboard does                                                                                                                                                                                                     |
| **Pictures and effects** | A picture of the app, its glow, what spins, how it appears, and the part of a progress bar that fills                                                                                                                                                            |
| **Components**           | The native one of Android or iOS, its responsive variant, the ones of what is chosen or can't be used, what the app can change in its copies, a calendar, a navigation, the notice of what is under construction, a bar of the system, or something made by hand |
| **Description**          | What the team should know                                                                                                                                                                                                                                        |

A copy has what its component says, also if the component is in a library, until somebody says another
thing of that copy.

### The window

- **This layer**: what the selected layer says, what is left to fix in it, and its JSON.
- **Whole file**: everything that is left to fix, with a button for all that has only one right answer;
  all the texts and languages, the screens, the clicks, the fields, the lists and the whole JSON.
- **Preview**: the selected screen or layer in another language. It is only to look.

### A screen in another language

Open **Preview** and select a screen, or any layer of it. The window draws it with its translations and lays
it out again, so that a longer text is seen as it would be. It follows what is selected and what changes in
the design, can be made larger, and says how many texts have no words in that language: those stay as they are in the design.

Nothing is written in the file, and nobody else sees it. It is an approximate view, made with the HTML and
CSS that Penpot gives of the design: a text with a shadow or a line around it stays in the language of the
design, and the fonts that were uploaded to Penpot are seen with another one. For an exact picture, `penpot-cli picture --language es`.

### Texts with several colors

Penpot applies a color token to a whole text, not to some of its words. In Blueprint, some words of a
text can have their own tokens. It paints them in the design, and paints them again when the theme
changes while its window is open.

### Try it

There is no release yet. With [Node.js](https://nodejs.org) 22.12 or later:

```sh
npm install
npm run build
npm run serve
```

Then, in Penpot, open the plugins with `Ctrl + Alt + P` and install
`http://localhost:4401/manifest.json`.

### Other programs

The data is the shared plugin data of the file, with the namespace `penpot-blueprint`. See
[the format](docs/format.md).

[penpot-cli](https://github.com/JavierSegoviaCordoba/penpot-cli) reads and writes it from the command
line, without the window. Give it the same address as Penpot:

```sh
penpot-cli extension add http://localhost:4401/manifest.json
```

| Command                                                             |                                                                        |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `penpot-cli blueprint json "Shop/App" --out app.json`               | The whole file as one JSON                                             |
| `penpot-cli blueprint put "Shop/App" app.json`                      | Each layer and each string of that JSON ends as there                  |
| `penpot-cli blueprint text "Shop/App" "Payment > title"`            | A fixed text, with a key; or `--data price`, and `--number`            |
| `penpot-cli blueprint translate "Shop/App" payment.title es "Pago"` | What a text says in a language                                         |
| `penpot-cli blueprint click "Shop/App" "Pay now" --screen Payment`  | What a click does; or `--action`, `--link`, `--outside` or `--missing` |
| `penpot-cli blueprint state "Shop/App" "Trips empty" Empty`         | The state that a board draws                                           |
| `penpot-cli blueprint set "Shop/App" "Trips" scroll vertical`       | Any part of a layer                                                    |
| `penpot-cli blueprint set "Shop/App" "Icons" screen null`           | That board is not a screen                                             |
| `penpot-cli fixes "Shop/App" --from blueprint`                      | What is left to fix, the same as in the window                         |
| `penpot-cli fix "Shop/App" --from blueprint`                        | Writes what has only one right answer                                  |
| `penpot-cli picture "Shop/App" Payment --language es`               | The screen with its translations, painted by the renderer of Penpot    |

A value that Blueprint would not understand is refused, and an open window sees each change at once.

### For AI agents

[`skills/penpot-blueprint`](skills/penpot-blueprint/SKILL.md) is a plain [Agent Skill](https://agentskills.io) about how to
model a design with it, that people can read as a guide too. Copy or link its folder where your agent reads its
skills. [AGENTS.md](AGENTS.md) is for changing this project.

### Development

```sh
npm run check   # format, types and tests
npm run format
```

| Folder       |                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------- |
| `src/format` | The JSON: what can be said, and how it is saved                                           |
| `src/model`  | What a copy inherits, the keys, the pieces of a text, and a file for each kind of problem |
| `src/plugin` | What runs inside Penpot. It reads and writes, and decides nothing                         |
| `src/ui`     | The window                                                                                |
| `src/cli`    | What it adds to penpot-cli: its commands, and the same rules as the window                |

## License

```
Copyright 2026 Javier Segovia Córdoba

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

   https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```
