# Plane groups: design

The design language of the family is in
[symcrys/.github, DESIGN.md](https://github.com/symcrys/.github/blob/main/DESIGN.md) and applies
here. This file holds only what is specific to this app.

- Icon: `public/icons/favicon.svg`, the pattern without end.
- Ground, surfaces, control and link colour of the family: `css/familie.css`, imported by the style
  sheets of app, script, quiz and help.
- Subject colours (viewing directions, handedness, rotation axes) and type:
  `pakete/gemeinsam/css/base.css`. Images of the object are blue for the same handedness and orange
  for the mirror image.
- Diagrams follow International Tables for Crystallography, Vol. A: *a* points down, *b* to the
  right, origin top left.
- The layout of this app is not final: it is to be optimised, and is no pattern for other apps yet.
  [`GUIDE.md`](GUIDE.md) still describes an earlier layout in places (side bar, panel headers, zoom
  buttons). For where controls are and how they are shown, the app holds; do not move them back to
  match the text ([#4](https://github.com/symcrys/plane-groups/issues/4)).
