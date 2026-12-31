---
name: penpot-blueprint
description: How to say what every layer of a Penpot design means with Penpot Blueprint - texts and translations, clicks, screens and states, lists, fields, keyboard, names for screen readers - from its window or with penpot-cli. Read it before modelling a design for whoever builds the app, before writing its data from a program, and when a file has data of the namespace penpot-blueprint.
---

# Modelling a design with Penpot Blueprint

A design shows how an app looks. Blueprint saves the rest in the layers, as data: which words are translated, where a click goes, what repeats. A person says it
in the window of the plugin; a program, with [penpot-cli](https://github.com/JavierSegoviaCordoba/penpot-cli). Both write the same.

The names of the parts and their values are in [the format](https://github.com/JavierSegoviaCordoba/penpot-blueprint/blob/main/docs/format.md). This page is how to use them well.

## Before writing

1. `penpot-cli extension` has to list `blueprint`. If not, a person adds it: see the [README](https://github.com/JavierSegoviaCordoba/penpot-blueprint/blob/main/README.md#other-programs).
2. Save a version: `penpot-cli save "Shop/App" "before Blueprint"`.
3. Read what is there: `penpot-cli blueprint json "Shop/App" --out app.json`, or one layer with what it has from its component:
   `penpot-cli blueprint json "Shop/App" "Checkout > Pay"`.
4. Try each write with `--dry`. `penpot-cli undo` puts the last one back.

## Order

**The components first**, in their library. Then the screens, that only say what is different in them.

1. **Languages**, in the window: the first one is the one of the design.
2. **Boards**: what each one is. Until it is said, nothing is made of a board. Give a state its screen, and take out what is not a screen.
3. **Clicks**, **fields**, **lists**.
4. **Texts**: fixed or data. Then keys and translations.
5. **Look at it in the other languages**: the tab Preview of the window, with the screen or a layer selected. It lays it out again with the translations, says how many
   texts have none, and does not change the design. A program gets an exact picture, the list of those texts and the ones that do not fit with
   `penpot-cli picture "Shop/App" Payment --language es --json`.
6. **What is left**: `penpot-cli fixes "Shop/App" --from blueprint`, the same list as in the window.

```sh
penpot-cli blueprint set "Shop/App" "Orders" screen '{"name":"Orders","size":"wide","opens":"page"}'
penpot-cli blueprint state "Shop/App" "Orders empty" Empty --of Orders
penpot-cli blueprint set "Shop/App" "Icons" screen null                          # it is not a screen
penpot-cli blueprint click "Shop/App" "Checkout > Pay" --screen Payment
penpot-cli blueprint click "Shop/App" "Checkout > Copy" --action "Copies the code"
penpot-cli blueprint click "Shop/App" "Checkout > Help" --outside "Help center" --back Checkout
penpot-cli blueprint set "Shop/Library" "Input / email" field '{"type":"email"}'
penpot-cli blueprint set "Shop/App" "Orders > rows" list '{"name":"orders"}'
penpot-cli blueprint text "Shop/App" "Orders > title" --key orders.title
penpot-cli blueprint text "Shop/App" "Orders > total" --data total
penpot-cli blueprint text "Shop/App" "Orders > count" --data count --number
penpot-cli blueprint set "Shop/Library" "Progress bar > fill" progress width
penpot-cli blueprint set "Shop/Library" "Chip" variants '{"selected":"checked = yes","disabled":"state = disabled","chosenByApp":["tone"]}'
penpot-cli blueprint translate "Shop/App" orders.title es "Pedidos"
penpot-cli blueprint set "Shop/App" "Calendar > previous" accessibleName "Previous day"
```

`penpot-cli blueprint` lists the commands, and `penpot-cli blueprint <command> --help` their options.

## Rules

- **Say it once, in the component.** A copy only says what is different there. `set <file> <layer> <part> --reset` makes a copy follow its component again;
  `null` takes away what the component says.
- **A part is written whole.** To change the type of a field in a copy, write its `error` and its variants again too: read it with `json` before.
- **A click of the prototype already decides**, when it goes to a screen or back. Do not say it twice: two answers can end up different.
- **A component that is clicked, and whose copies go to different places**, says
  `{"kind":"undecided"}` in its `click`. Each copy, or its link of the prototype, says where.
- **A click knows its screen by its id**, so a board can change its name. One that is deleted and drawn again is another one.
- **A duplicated board says that it is the same screen** as the first one. Write its `screen` with the new name at once, and look at its clicks.
- **The texts inside a `list` are examples**, and the app gives the real ones: they are not translated here. A row that is always there is not in a `list`.
- **A click to another file** needs its screens listed in the library: `penpot-cli blueprint screens "Shop/Library" "Shop/App" "Shop/Account"`. Do it again when
  those files have new screens.
- **Every arrow, bell or "..." has a name for screen readers**: what it does, and not what it looks like.
- **Data and fixed are different things.** An amount, a date or a name of a person is data. A word of the design is fixed, and one of several, as the label of a
  status, is fixed and `--chosen`.
- **`chosen` is only for words that the app picks among several.** On a title or a button that always says the same, it makes the code ask for that text.
- **Data is a text until somebody says that it is a number**, with `"number": true`: a count is one, and a code or a phone is not. The number of a string with
  plural forms says it in its piece.
- **The names of the variants say nothing by themselves.** `variants` says which one is of what is chosen, which one of what can't be used, and which properties
  the app can change in the copies. It is of the whole component: the window and `set` write it in all of
  its variants, but `put` and `do` write only where you say. After renaming
  a variant, look at `fixes`.
- **Every text says what happens if it is too long**, with `room`, in its component: `{"tooLong":"wrap"}`, one or more lines with an `ellipsis`, or `shrink`. `fixes --from blueprint` finds the ones that do not, with the answer that their box gives. An amount of money never has an ellipsis: it gets smaller, or takes more lines.
- **A text that does not fit in another language is a fault of the design.** Mend the component (more lines, an ellipsis, room to grow), and not only the translation.
- **A key is needed to translate here.** Do not accept all the proposed ones at once: the same word can be two things, as "Open" in a button and in a status.
- **Do not repeat it** in the name of the layer nor in the annotation of the component.

## Writing many at once

`penpot-cli blueprint put "Shop/App" app.json` leaves each layer and each string of the JSON **exactly** as there: a part that the JSON does not have is taken away
from that layer. So start from what `json` gives for those layers, change only what you want, and compare the `json` of before and after: a `chosen` or a `room` left out is lost without a word. The layers that are not in it stay. With `--whole`, they lose what they say too: only for a JSON of the whole file, just read.

A list of operations for `penpot-cli do` can write the data next to other changes, as a new name of the layer. It is checked too. See
[to write in it](https://github.com/JavierSegoviaCordoba/penpot-blueprint/blob/main/docs/format.md#to-write-in-it).

## Finished when

- `fixes --from blueprint` finds nothing, or a person has seen what is left.
- What reads the data has read it: generate the code again and compare it with the one of before.
