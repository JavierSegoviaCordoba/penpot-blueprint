# The format

Everything is in the shared plugin data of Penpot, with the namespace `penpot-blueprint`. It is inside
the file: it stays if the plugin is removed, and it goes in an exported `.penpot`.

Each thing has its own key, so two people or programs can change different things at once.

## In the file

| Key            | Value                                                                                 |
| -------------- | ------------------------------------------------------------------------------------- |
| `languages`    | `["en", "es"]`. The first one is the language of the design                           |
| `string:<key>` | What a string says in each language, as `{ "en": "Pay now", "es": "Pagar ahora" }`    |
| `revision`     | Any other value after each write                                                      |
| `screen:<id>`  | A screen of any file, listed in the library: `{ "name", "file", "fileName", "page" }` |
| `program`      | The program that wrote last and when: `{ "name": "penpot-cli", "at": 1767225600000 }` |

A string that changes with a number has a form for each plural category of its language:

```json
{ "en": { "one": "{count} seat left", "other": "{count} seats left" } }
```

In a string, `{count}` is what the app puts, and `<terms>terms of use</terms>` are words with their own
look. A translation has to have the same ones, in any order.

## In a layer

Each part is a key, and its value is `{ "of": "<the id of the layer>", "value": … }`.

| Key              | Value                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`           | `{ "kind": "fixed", "key": "payment.pay_now" }` or `{ "kind": "data", "name": "price" }`. What the app puts is a text, so `007` stays `007`; with `"number": true` it is a number, as `{ "kind": "data", "name": "count", "number": true }`. A fixed one with `"chosen": true` is one of several strings, and the app chooses which one, as the label of a status                                                                |
| `room`           | `{ "lines": 1, "tooLong": "ellipsis" }`, or `shrink` or `icon`, or `{ "tooLong": "wrap" }` for all the lines that it needs. Every text has one, but not what is written in a field, and an amount of money has no `ellipsis`. With `shrink`, `smallest` is the token of the smallest typography; without it, it is the smallest one of the file. A text that doesn't fit even as small as that takes more lines: it is never cut |
| `click`          | What a click does, [below](#a-click); `as`: `tab`, `checkbox`, `radio`, `switch`                                                                                                                                                                                                                                                                                                                                                 |
| `list`           | `{ "name": "trips" }`                                                                                                                                                                                                                                                                                                                                                                                                            |
| `scroll`         | `"vertical"` or `"horizontal"`                                                                                                                                                                                                                                                                                                                                                                                                   |
| `screen`         | `{ "name": "Trips", "size": "narrow", "opens": "page" }`, and `title`, `state`, `outside`, `underConstruction`. It `opens` as a `page`, `dialog`, `sheet`, `panel` (at the end side), `drawer` (at the start side) or `menu`. `outside` is what opens it from outside the app, as `"A link of an email"`, or only `true`                                                                                                         |
| `field`          | `{ "type": "email" }`, and `error`, `focusedVariant`, `errorVariant`, `duration`, `selectAll`. `type` `choice` is one of a list: nothing is written in it, and all of it opens the list. `duration` is the number token with the milliseconds that the change to those variants takes                                                                                                                                            |
| `keyboard`       | `startsHere`, `enter`: `next` or `submit`, `arrowsStep`, `tabSkips`, and `keys`, [below](#the-keys-of-a-field)                                                                                                                                                                                                                                                                                                                   |
| `effects`        | `spins`, `glow`: `reflection`, `color` or `shadow`, `appears`: `fade`, `slide` or `grow`, `hover`: of a picture, `shine`, `zoom` or both. With `shadow`, in a component, all of its shadow has the main color of its picture                                                                                                                                                                                                     |
| `progress`       | `"width"` or `"height"`: this layer is the part of its track that fills, as in a progress bar or the bar of a chart, and that is the side that grows. It is said in the component                                                                                                                                                                                                                                                |
| `picture`        | `{ "kind": "fixed" }` or `{ "kind": "data", "name": "photo" }`                                                                                                                                                                                                                                                                                                                                                                   |
| `native`         | `["material", "apple"]`, or one of them                                                                                                                                                                                                                                                                                                                                                                                          |
| `calendar`       | `{ "view": "month" }`, or `week`, `months` or `year`                                                                                                                                                                                                                                                                                                                                                                             |
| `custom`         | `{ "name": "route map" }`                                                                                                                                                                                                                                                                                                                                                                                                        |
| `navigation`     | `true`                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `shared`         | `true`: the app gives the data of this component once, and every screen shows the same                                                                                                                                                                                                                                                                                                                                           |
| `notice`         | `"underConstruction"`: what the screens under construction show in the place of what is not made. Only one component is it                                                                                                                                                                                                                                                                                                       |
| `systemBar`      | `"status"`, `"navigation"` or `"pinned"`                                                                                                                                                                                                                                                                                                                                                                                         |
| `responsive`     | `{ "variant": "size = compact" }`                                                                                                                                                                                                                                                                                                                                                                                                |
| `variants`       | What the variants of a component mean, [below](#the-variants-of-a-component)                                                                                                                                                                                                                                                                                                                                                     |
| `accessibleName` | `"Previous day"`: what it is for who can't see it, as an arrow. What has words says it with them                                                                                                                                                                                                                                                                                                                                 |
| `description`    | `"…"`                                                                                                                                                                                                                                                                                                                                                                                                                            |

The exact values are in [`format.schema.json`](format.schema.json), that is made from
[`src/format`](../src/format). [`format.cases.json`](format.cases.json) has values of every part, right and
wrong: another reader that says the same of all of them reads this format. A reader refuses what it does
not know, and never leaves it out in silence.

A board without `screen` is one that nobody has decided: nothing is made of it, and it is something to
fix. The window proposes a page with the name of the board: `narrow` if it has less than 600 of width,
and `wide` if not.

A board whose `screen` is `null`, as `{ "of": "<the id of the board>", "value": null }`, is not a screen:
it is a sheet of icons, or a page of notes. Nothing is made of it, but the components that are in it are
still components. A click cannot go to it.

### A click

| `kind`      | What it does                      | The rest                                                                                             |
| ----------- | --------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `screen`    | It goes to a screen               | `id` and `name` of its board, and `file` when it is of another one                                   |
| `action`    | Something in the app              | `description`: `"Saves the changes"`                                                                 |
| `link`      | It opens a web                    | `url`                                                                                                |
| `outside`   | It leaves the app                 | `name`: `"Help center"`; and `back`, the `id`, `name` and `file` of the screen that it comes back to |
| `missing`   | It goes to a screen not drawn yet | `name`, if it is known: `"Refunds"`                                                                  |
| `undecided` | Nobody has said it yet            |                                                                                                      |

```json
{
  "kind": "outside",
  "name": "Help center",
  "back": { "id": "00000000-0000-0000-0000-000000000001", "name": "Orders" }
}
```

### The keys of a field

`arrowsStep` is that the arrows up and down change its number, and `enter` is what Enter does. Any other
thing is in `keys`, a key and what it does:

```json
{ "keys": { "arrowRight": "increment", "arrowLeft": "decrement", "escape": "dismiss" } }
```

The keys are `arrowUp`, `arrowDown`, `arrowLeft`, `arrowRight`, `enter`, `escape`, `tab` and `shiftTab`.
They can `increment` or `decrement` its number, go to the `next` or the `previous` field, `submit`,
which presses the button, or `dismiss`, which closes what is open.

### The pieces of a text

```json
{
  "kind": "fixed",
  "key": "welcome.see_you",
  "pieces": [
    { "name": "name", "words": "Jane", "data": true, "color": "color.success" },
    { "name": "terms", "words": "terms of use", "color": "color.primary", "weight": "weight.bold" }
  ]
}
```

They are in the order of the text, and `words` is what the design says there. Each one is looked for after
the one before it, and with `skips` it leaves that many of the same words: in `3 of 3 seats`,
`{ "name": "total", "words": "3", "skips": 1, "data": true }` is the second `3`. `color`, `weight` and
`typography` are names of tokens.

A piece with `data` can be a number too: `{ "name": "count", "words": "3", "data": true, "number": true }`.
When the string has plural forms, the first piece with `number` is the one that chooses the form. Without
any, nobody has said the quantity, and it is something to fix.

### The variants of a component

```json
{ "selected": "checked = yes", "disabled": "state = disabled", "chosenByApp": ["tone"] }
```

`selected` is the variant that draws it when it is chosen, and `disabled` the one when it can't be used.
`chosenByApp` has the properties whose value the app can change in the copies: the others stay as in the
design. Each part can be missing, and then nobody has said it: a component without `selected` is never
chosen, whatever the names of its variants are.

The names are the ones of its properties and values, as `property = value`. A name that the component
does not have is something to fix. A copy has what its own variant says, so it is written in all
the variants of the component, and the same: another thing in one of them is something to fix. So is
any other part of a component that only some of its variants say, but `click`: a variant that can't be
used has none, and the ones that have it are clicked in the same way.

### Where each part can be

| Layer                    | Parts                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| A component              | All but `text`, `room`, `screen`, `list` and `progress`                                                                        |
| A whole screen           | `screen` and `scroll`, that is not `horizontal`                                                                                |
| A text                   | `text`, `room` and `click`; in a copy, `keyboard`, `effects` and `picture` too                                                 |
| A copy, or a layer of it | `click`, `list`, `scroll`, `field`, `keyboard`, `effects`, `picture`, `custom`, `navigation`, `systemBar` and `accessibleName` |
| A layer of a component   | `click`, `list`, `scroll`, `keyboard`, `effects`, `picture`, `accessibleName` and `progress`                                   |
| A layer of a screen      | `click`, `list`, `scroll`, `effects`, `calendar`, `navigation` and `picture`                                                   |

All of them can have a `description`. Only a component is `native`, `responsive` or `shared`, has
`variants`, is the `notice`, or gives its shadow the color of its picture. Only a component, or a copy of
one, is clicked as something that is not a button.

### What a copy has

A copy has the parts of its component, and of the component of that one if it has it. Penpot copies the
data of a layer to its copies, so a value whose `of` is one of the layers that the copy follows is
**not** of the copy: read the one of the component, which can be newer.

`"value": null` takes away what the component says. If a copy says other words than its component, its
text is fixed too, but without a key.

## To write in it

1. Read the key, and compare it with what you saw before. If it is another thing, somebody changed it.
   `was` does it in the operation `plugin-data` of penpot-cli.
2. Write the value, with the `of` of that layer.
3. Change `revision` in the file, and write who you are in `program`. An open window looks at both, reads
   the file again, and says for a minute that a program is connected.

Penpot takes some seconds to save what a person does. If a program writes the same key of the same layer
in those seconds, what the person did wins.
