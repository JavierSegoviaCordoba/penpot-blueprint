# Penpot Blueprint

A [Penpot](https://penpot.app) plugin that says what every layer means: which texts are fixed and how
they are translated, where a click goes, what repeats, what each screen is, what a field takes…

A design shows how an app looks. Whoever builds it, a person or a program, has to guess the rest.
Blueprint keeps that rest inside the Penpot file, next to each layer, as JSON that any program can
read and write.

### What a layer can say

|                          |                                                                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Text**                 | It is fixed, with a key and its translations, or it is data of the app. Some of its words can be data, or have their own color and weight by token |
| **Space**                | How many lines it has at most, and what happens if it is too long                                                                                  |
| **Clickable**            | It goes to a screen, does an action or opens a web                                                                                                 |
| **Screen**               | Its name, its window, how it opens, and the state that it draws                                                                                    |
| **Lists**                | It repeats, or it scrolls                                                                                                                          |
| **Fields**               | What is written in it, its error, and what the keyboard does                                                                                       |
| **Pictures and effects** | A picture of the app, its glow, what spins and how it appears                                                                                      |
| **Components**           | The native one of Android or iOS, its responsive variant, a calendar, a navigation, a bar of the system, or something made by hand                 |
| **Description**          | What the team should know                                                                                                                          |

A copy has what its component says, also if the component is in a library, until somebody says another
thing of that copy.

### The window

- **This layer**: what the selected layer says, what is left to fix in it, and its JSON.
- **Whole file**: everything that is left to fix, all the texts and languages, the screens, the
  clicks, the fields, the lists and the whole JSON.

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
