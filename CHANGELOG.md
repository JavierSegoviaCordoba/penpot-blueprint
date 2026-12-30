# Changelog

## [Unreleased]

### Added

- data that is a number, in a whole text or in a piece of it, `number`: without it, `007` stays `007`
- the part of a progress bar or of a chart that fills, `progress`, and the side that grows
- what the variants of a component mean, `variants`: the one of what is chosen, the one of what can't be used,
  and the properties that the app can change in the copies. It is written in all the variants at once
- more to fix: a variant that is gone, also of a field or the responsive one, the variants of a component that
  say different things, and a plural without the piece that is its number, which the preview does not guess any more
- a field that is one of a list, `field.type` `choice`;
  and `shared`, a component whose data the app gives once
- what a picture does under the pointer: a light sweeps over it, it comes closer, or both
- what a layer means, saved in the Penpot file: texts, translations, plurals, clicks, screens, lists,
  fields, keyboard, effects, pictures, special components and descriptions
- the copies have what their component says, also from a library, and also when they were swapped or are
  inside another component, and can say another thing
- a piece of a text can be the second one of the same words, as the last `3` of `3 of 3 seats`
- words of a text with their own color, weight or typography by token, painted again with each theme
- the states of a screen, found among the ones of the file, and all of them side by side
- what happens with a text that is too long, which every text has to say: more lines, an ellipsis, smaller
  letters or only its icon. What its box does in the design is filled at once in all the texts that lack it,
  and an amount of money with an ellipsis is something to fix
- what could not be saved is said, and what was written in the field stays there to try it again
- penpot-cli writes only over what it read: if somebody changed it meanwhile, nothing is written
- a layer of a copy that has another name than in its component, and nobody can say which one it is, is said
- a page that cannot be read is said, with its reason, and the others are read
- the strings that no layer says, in a list, with a button that takes one away
- more to fix: a board that nobody has decided, what only some variants of a component say, data in a layer
  that cannot have it, a field that says only a part, a text that cannot do what it says when it is too
  long, a key that the code cannot use, a token that is not in the file, and the broken data of a library
- a list of what is left to fix, for the selected layer and for the whole file, without what is hidden in a
  copy
- one button that fixes all that has only one right answer: a key that is gone, a click with the old
  name of its screen, and what the box of a text does when it is too long. What to do with an amount is
  a proposal
- the format as a [JSON Schema](docs/format.schema.json), and [cases](docs/format.cases.json) that any other
  reader of it can check itself with
- an extension for penpot-cli: the whole file as JSON in both ways, commands for texts, translations,
  clicks, states and any other part, and the same list of what is left to fix
- what is clicked (tab, checkbox, radio, switch), the variants of a field while writing and with an error,
  room for a pinned bar, and clicks to screens of other files, listed in the library by
  `penpot-cli blueprint screens`
- the name for screen readers of what has no words, as the arrow of the previous day: a person writes it
- clicks that leave the app, and come back to a screen or not, and clicks to a screen that is not drawn
  yet, whose names are picked among the ones of the file
- texts that are one of several, and the app chooses which one
- the smallest typography of a text that gets smaller, and the time that a field takes to change, by token
- what each key does in a field, besides Enter and the arrows
- the drawer as a way to open a screen, and what opens a screen from outside
- the component that is the notice of the screens under construction, and the shadow of a component with
  the color of its picture
- the boards that are not screens, as a sheet of icons or a page of notes: nothing is asked of them, and
  no click goes to them
- a click with a link of the prototype of Penpot to a screen, or back, is decided already, and a link to
  a web is proposed
- a third tab, Preview, only to look: the selected screen or layer in another language, without changing the
  design, and how many of its texts have no words there. `penpot-cli picture --language` gives an exact picture
- a notice when a program, as penpot-cli, is writing in the same file
