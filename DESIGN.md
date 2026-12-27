# Design

Archive Explorer is a lovingly sorted crate of finds: tapes, books, films and game cartridges. It feels curious, warm and well made. The finds are the stars, and the design holds back.

## What makes it recognizable

1. **The petrol wall.** Navigation and the entrance are petrol in every theme.
2. **The label strip.** Cream with an orange stripe at the bottom, taken from the cassette. It marks section titles, the media type, the current menu item and the active filter, and nothing else.
3. **Shelves.** Finds in a row stand on a line at the bottom and keep their real shape: wide films, square records, tall books.
4. **The curious cassette.** It appears while loading, in empty lists, offline, on errors and on first start, always with one clear next step.

The Rec Room is dark in every theme, like an arcade.

## Colors

| Token | Light | Dark | Sepia | Use |
|---|---|---|---|---|
| `page` | #EDEEE6 | #0C1D1F | #EFE3C6 | Background |
| `raised` | #FBFBF6 | #132B2D | #F8F0DC | Dialogs, fields |
| `ink` | #0B2E31 | #F3EDDD | #2A2A1E | Text |
| `soft` | #445F5B | #A3BDB8 | #5A5642 | Secondary text |
| `board` | #0E5A5E | #3DB5AC | #0E5A5E | Shelf lines, focus |
| `edge` | #66807A | #5F8583 | #857A58 | Borders of controls |
| `link` | #0E5A5E | #6FD0C7 | #0B4E52 | Links |
| `wall` | #0A4144 | #0A4144 | #0A4144 | Navigation, entrance |
| `label` | #FFF1CF | #FFF1CF | #FFF8E6 | Label strip, always with `#0B2E31` text |
| `stripe` | #F0713C | #F0713C | #F0713C | Stripe, one main action per view |

The values live in `styles/tokens.css`; `tests/unit/designTokens.test.ts` checks their contrast. In light, the page is warm without being yellow, so it stays clearly apart from sepia ([comparison](docs/design/light-background.png), option A).

Orange is never a text color. The accent the user picks replaces `board` and `link`; wall, label and stripe stay.

## Type

- **Anybody**, wide and heavy, for titles. It recalls the lettering on tape sleeves. Never for running text, never in all caps.
- **Atkinson Hyperlegible Next** for everything else. It was made for readers with low vision.
- Both are under the OFL 1.1 and served by the app itself, as `Archive Title` and `Archive Text`. `scripts/build-fonts.py` limits them to what the app needs and removes the slash from the zero, so that a year like 1902 is easy to read.
- Sizes: 13, 14.5, 16 (body), 17, 20, 26, 34. Line length up to 66 characters.

## Steps

- Spacing: 4, 8, 12, 16, 24, 32, 48
- Corners: 3 for labels, 6 for controls, 8 to 10 for large surfaces
- Shadow: only a hard 2 px edge under objects, and one soft shadow under dialogs
- Motion: 120 ms for a response, 220 ms for opening. Nothing moves on its own except the reels while loading. With reduced motion nothing moves.
- Targets: at least 44 px

## Name

The app is called **Archive Explorer** everywhere, set in the title font. Repository and address keep their longer name. The app is independent of the Internet Archive, and says so.

## Icons

Every area shows its medium, built like the logo: a solid shape with the details cut out. Film reel for films, cassette for audio, cartridge for games, book spines for Books, a manuscript page for Scriptorium, slide for images, browser window for web pages, crate for the library.

## Covers

Many covers in the archive are tiny, black or missing. If there is none, the app draws a sleeve with the title and the object of its medium. It never shows the Archive's temple or a random photo.

## Not allowed

Glass effects, neon, decorative gradients, glow, cards inside cards, all-caps labels, and more than one orange button per view.
