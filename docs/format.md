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

| Key           | Value                                                                                                                                                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`        | `{ "kind": "fixed", "key": "payment.pay_now" }` or `{ "kind": "data", "name": "price" }`                                                                                                                                                              |
| `room`        | `{ "lines": 1, "tooLong": "ellipsis" }`, or `shrink` or `icon`                                                                                                                                                                                        |
| `click`       | `{ "kind": "screen", "id": "…", "name": "Payment" }`, `{ "kind": "action", "description": "…" }`, `{ "kind": "link", "url": "…" }` or `{ "kind": "undecided" }`; `as`: `tab`, `checkbox`, `radio`, `switch`; `file` when the screen is of another one |
| `list`        | `{ "name": "trips" }`                                                                                                                                                                                                                                 |
| `scroll`      | `"vertical"` or `"horizontal"`                                                                                                                                                                                                                        |
| `screen`      | `{ "name": "Trips", "size": "narrow", "opens": "page" }`, and `title`, `state`, `outside`, `underConstruction`                                                                                                                                        |
| `field`       | `{ "type": "email" }`, and `error`, `focusedVariant`, `errorVariant`, `selectAll`                                                                                                                                                                     |
| `keyboard`    | `startsHere`, `enter`: `next` or `submit`, `arrowsStep`, `tabSkips`                                                                                                                                                                                   |
| `effects`     | `spins`, `glow`: `reflection` or `color`, `appears`: `fade`, `slide` or `grow`                                                                                                                                                                        |
| `picture`     | `{ "kind": "fixed" }` or `{ "kind": "data", "name": "photo" }`                                                                                                                                                                                        |
| `native`      | `["material", "apple"]`, or one of them                                                                                                                                                                                                               |
| `calendar`    | `{ "view": "month" }`, or `week`, `months` or `year`                                                                                                                                                                                                  |
| `custom`      | `{ "name": "route map" }`                                                                                                                                                                                                                             |
| `navigation`  | `true`                                                                                                                                                                                                                                                |
| `systemBar`   | `"status"`, `"navigation"` or `"pinned"`                                                                                                                                                                                                              |
| `responsive`  | `{ "variant": "size = compact" }`                                                                                                                                                                                                                     |
| `description` | `"…"`                                                                                                                                                                                                                                                 |

The exact values are in [`src/format`](../src/format).

A board without `screen` is a page with the name of the board: `narrow` if it has less than 600 of
width, and `wide` if not.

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

They are in the order of the text, and `words` is what the design says there. `color`, `weight` and
`typography` are names of tokens.

### What a copy has

A copy has the parts of its component, and of the component of that one if it has it. Penpot copies the
data of a layer to its copies, so a value whose `of` is one of the layers that the copy follows is
**not** of the copy: read the one of the component, which can be newer.

`"value": null` takes away what the component says. If a copy says other words than its component, its
text is fixed too, but without a key.

## To write in it

1. Read the key, and compare it with what you saw before. If it is another thing, somebody changed it.
2. Write the value, with the `of` of that layer.
3. Change `revision` in the file, and write who you are in `program`. An open window looks at both, reads
   the file again, and says for a minute that a program is connected.

Penpot takes some seconds to save what a person does. If a program writes the same key of the same layer
in those seconds, what the person did wins.
