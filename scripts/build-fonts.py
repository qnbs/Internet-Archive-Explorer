"""Builds the two font files the app ships from the Fontsource packages.

Needs `pip install fonttools brotli`. Run it with the folder that holds the unpacked
npm packages @fontsource-variable/anybody and @fontsource-variable/atkinson-hyperlegible-next
(version 5.3.1), each as <folder>/<name>/package. The results are committed.

    python3 scripts/build-fonts.py <folder>

Changes to the originals, which the SIL Open Font License allows:
- Text: the zero has no slash, because "1902" reads better that way. It is the capital O,
  made as narrow as the other digits.
- Titles: only the width and the weights that the app uses.
"""

import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.varLib.instancer import instantiateVariableFont

ZERO_WIDTH = 0.84
TITLE_WIDTH = 112
TITLE_WEIGHTS = (600, 800)
PHANTOM_POINTS = 4

source = Path(sys.argv[1])
target = Path(__file__).parent.parent / "assets" / "fonts"


def fontsource(name: str, file: str) -> TTFont:
    return TTFont(source / name / "package" / "files" / f"{name}-{file}.woff2")


def advance_change(variation) -> int:
    """How much wider a glyph gets in a variation; the second phantom point holds it."""
    point = variation.coordinates[-PHANTOM_POINTS + 1] if variation else None
    return point[0] if point else 0


def narrowed(letter, zero):
    """How the letter changes in one weight, as narrow as the zero and centered in its advance."""
    recenter = (advance_change(zero) - advance_change(letter) * ZERO_WIDTH) / 2
    outline = letter.coordinates[:-PHANTOM_POINTS]
    if None in outline:
        raise SystemExit("The letter O uses inferred points; decode them first.")
    phantoms = zero.coordinates[-PHANTOM_POINTS:] if zero else [(0, 0)] * PHANTOM_POINTS
    moved = [(round(x * ZERO_WIDTH + recenter), y) for x, y in outline]
    return type(letter)(dict(letter.axes), moved + list(phantoms))


def open_zero(font: TTFont) -> None:
    """Replaces the outline of the zero, in every weight, and keeps its advance width."""
    glyphs, variations = font["glyf"], font["gvar"].variations
    zero, letter = glyphs["zero"], glyphs["O"]
    advance, _ = font["hmtx"]["zero"]
    # Read before the outline changes, because they are decoded against it.
    zero_variations, letter_variations = variations["zero"], variations["O"]

    xs = [x * ZERO_WIDTH for x, _ in letter.coordinates]
    shift = (advance - max(xs) - min(xs)) / 2
    zero.coordinates = GlyphCoordinates(
        [(round(x + shift), y) for x, (_, y) in zip(xs, letter.coordinates)]
    )
    zero.flags = letter.flags
    zero.endPtsOfContours = list(letter.endPtsOfContours)
    zero.numberOfContours = letter.numberOfContours
    zero.recalcBounds(glyphs)

    old = {tuple(sorted(v.axes.items())): v for v in zero_variations}
    variations["zero"] = [
        narrowed(variation, old.get(tuple(sorted(variation.axes.items()))))
        for variation in letter_variations
    ]
    font["hmtx"]["zero"] = (advance, zero.xMin)


def rename(font: TTFont, family: str) -> None:
    for record in font["name"].names:
        if record.nameID in (1, 4, 16):
            record.string = family


text = fontsource("atkinson-hyperlegible-next", "latin-wght-normal")
open_zero(text)
rename(text, "Archive Text")
text.flavor = "woff2"
text.save(target / "archive-text-basic.woff2")

for subset, name in (("latin", "basic"), ("latin-ext", "extended")):
    title = instantiateVariableFont(
        fontsource("anybody", f"{subset}-standard-normal"),
        {"wdth": TITLE_WIDTH, "wght": TITLE_WEIGHTS},
    )
    rename(title, "Archive Title")
    title.flavor = "woff2"
    title.save(target / f"archive-title-{name}.woff2")

extended = fontsource("atkinson-hyperlegible-next", "latin-ext-wght-normal")
rename(extended, "Archive Text")
extended.flavor = "woff2"
extended.save(target / "archive-text-extended.woff2")
