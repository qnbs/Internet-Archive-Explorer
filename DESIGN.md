# Design

Archive Explorer is a lovingly sorted crate of finds: tapes, books, films and game cartridges. It feels curious, warm and well made. The finds are the stars, and the design holds back.

## What makes it recognizable

1. **The petrol wall.** Navigation and the entrance are petrol in every theme.
2. **The label strip.** Cream with an orange stripe at the bottom, taken from the cassette. It marks section titles, the media type, the current menu item and the active filter, and nothing else.
3. **Shelves.** Finds in a row stand on a line at the bottom and keep their real shape: wide films, square records, tall books.
4. **The curious cassette.** It appears while loading, in empty lists, offline, on errors and on first start, always with one clear next step.

## Colors

| Token | Light | Dark | Sepia | Use |
|---|---|---|---|---|
| `page` | #E4ECE9 | #0C1D1F | #EFE3C6 | Background |
| `raised` | #F8FBFA | #132B2D | #F8F0DC | Dialogs, fields |
| `ink` | #0B2E31 | #F3EDDD | #2A2A1E | Text |
| `soft` | #41605F | #A3BDB8 | #5A5642 | Secondary text |
| `board` | #0E5A5E | #3DB5AC | #0E5A5E | Shelf lines, focus |
| `edge` | #5E807B | #5F8583 | #857A58 | Borders of controls |
| `link` | #0E5A5E | #6FD0C7 | #0B4E52 | Links |
| `wall` | #0A4144 | #0A4144 | #0A4144 | Navigation, entrance |
| `label` | #FFF1CF | #FFF1CF | #FFF8E6 | Label strip, always with `#0B2E31` text |
| `stripe` | #F0713C | #F0713C | #F0713C | Stripe, one main action per view |

Orange is never a text color. The accent the user picks replaces `board` and `link`; wall, label and stripe stay.

## Type

- **Anybody**, wide and heavy, for titles. It recalls the lettering on tape sleeves. Never for running text, never in all caps.
- **Atkinson Hyperlegible Next** for everything else. It was made for readers with low vision.
- Both are under the OFL 1.1 and served by the app itself.
- Sizes: 13, 14.5, 16 (body), 17, 20, 26, 34. Line length up to 66 characters.

## Steps

- Spacing: 4, 8, 12, 16, 24, 32, 48
- Corners: 3 for labels, 6 for controls, 8 to 10 for large surfaces
- Shadow: only a hard 2 px edge under objects, and one soft shadow under dialogs
- Motion: 120 ms for a response, 220 ms for opening. Nothing moves on its own except the reels while loading. With reduced motion nothing moves.
- Targets: at least 44 px

## Icons

Every area shows its medium, built like the logo: a solid shape with the details cut out. Film reel for films, cassette for audio, cartridge for games, book spines for Scriptorium, slide for images, browser window for web pages, crate for the library.

## Covers

Many covers in the archive are tiny, black or missing. If there is none, the app draws a sleeve with the title and the object of its medium. It never shows the Archive's temple or a random photo.

## Not allowed

Glass effects, neon, decorative gradients, glow, cards inside cards, all-caps labels, and more than one orange button per view.
