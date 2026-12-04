<!-- SPDX-License-Identifier: CC-BY-SA-4.0 -->
<!-- SPDX-FileCopyrightText: Lufox Digital GmbH -->

# Build fonts for social images

These TrueType files contain the glyphs from the site's self-hosted WOFF2 files
in `src/assets/fonts/`: Manrope 700 for headings and IBM Plex Sans 400 for
text, the Lufox fonts. Sharp's bundled text renderer silently falls back when
given those WOFF2 files. The generator uses the derived TTF containers instead;
this directory is outside the public asset passthrough.

The one-time conversion used FontTools 4.63.0 and Brotli 1.2.1. Neither is a
build or runtime dependency. The conversion was:

```python
from fontTools.ttLib import TTFont

font = TTFont(source, recalcBBoxes=False, recalcTimestamp=False)
# For a font whose license reserves a name, rename primary name-table records
# before saving. See provenance.json for the exact source and replacement names.
font.flavor = None
font.save(output, reorderTables=False)
```

`provenance.json` records the input/output SHA-256 values, original internal
font names, glyph counts and license checksums. Glyph order, every decomposed
glyph outline, Unicode character mapping and horizontal metrics were compared
after conversion and are unchanged.

The IBM Plex license reserves the name **Plex**. Comparing the derivative with
the committed Latin subset establishes unchanged outlines and metrics for that
subset; it does not establish functional equivalence to the copyright holder's
Original Version. The build derivative is therefore named **Lufox OG Text**,
subfamily `Regular`, and stored as `lufox-og-text-regular.ttf`. Its primary
family, unique identifier, full name and PostScript name were changed; the
original source names remain documented in `sourceNames` in `provenance.json`.
Its Pango description is `Lufox OG Text, Regular`. This follows the
[OFL FAQ, sections 2.2, 2.8 and 5.3](https://openfontlicense.org/ofl-faq/).
`ibm-plex-sans-OFL.txt` is the license as IBM publishes it, with the reserved
name; the source of that copy is recorded in `provenance.json`.

The Manrope license reserves no name, so `manrope-latin-700-normal.ttf` keeps
the names of its source. That WOFF2 is an instance of the variable font and
calls itself `Manrope ExtraLight`, subfamily `Bold`; its Pango description is
therefore `Manrope ExtraLight, Bold`.

Both fonts retain their original SIL Open Font License 1.1 notices beside the
derived containers, as `manrope-OFL.txt` and `ibm-plex-sans-OFL.txt`. The
original copyright and attribution records in the fonts remain unchanged. No
glyph outlines or metrics were edited, and the canonical public WOFF2 files are
unchanged.

The social images also use the Lufox horizontal logo
`../logos/lufox_horizontal_schwarz-blau.svg`, a byte copy of the file of the same
name in the lufox-branding skill (`assets/logos/`).
