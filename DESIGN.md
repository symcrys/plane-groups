# Plane groups: design

The design language of the family is in
[symcrys/.github, DESIGN.md](https://github.com/symcrys/.github/blob/main/DESIGN.md) and applies
here. This file holds only what is specific to this app.

- Icon: `public/icons/favicon.svg`, the pattern without end.
- Ground, surfaces, control and link colour of the family: `css/family.css`, imported by the style
  sheets of app, script, quiz and help.
- Subject colours (viewing directions, handedness, rotation axes) and type:
  `@symcrys/app-kit`, `css/base.css`. Images of the object are blue for the same handedness and orange
  for the mirror image.
- Diagrams follow International Tables for Crystallography, Vol. A: *a* points down, *b* to the
  right, origin top left.
- The layout of this app is at present the pattern for the learning apps. It may still change, for
  example through what building the Stereographic projection app shows. Where the controls are is
  described in [`GUIDE.md`](GUIDE.md).
