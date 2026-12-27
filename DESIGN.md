# Plane groups: design

The design language of the family is in
[symcrys/.github, DESIGN.md](https://github.com/symcrys/.github/blob/main/DESIGN.md) and applies
here. This file holds only what is specific to this app.

- Icon: `public/icons/favicon.svg`, the pattern without end.
- Surfaces, control and link colour of the family: `css/index.css`, for the app page. Script, quiz
  and help use the colours of `pakete/gemeinsam/css/base.css`.
- Subject colours (viewing directions, handedness, rotation axes) and type:
  `pakete/gemeinsam/css/base.css`. Images of the object are blue for the same handedness and orange
  for the mirror image.
- Diagrams follow International Tables for Crystallography, Vol. A: *a* points down, *b* to the
  right, origin top left.
- The layout of this app is not final: it is to be optimised, and is no pattern for other apps yet.
  [`GUIDE.md`](GUIDE.md), "Seitenleiste und Tafel" and "Zeichnung, Erklärungen, Zoom", still
  describes a side bar and other places of controls than the app has. For where things are, the app
  holds; do not move them back to match those sections. What they say about behaviour holds.
