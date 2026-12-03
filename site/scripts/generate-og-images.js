#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Lufox Digital GmbH
/** Build localized 1200x630 social images with bundled brand fonts and logo. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = dirname(fileURLToPath(import.meta.url));
const FONT_DIR = resolve(HERE, "../shared/fonts");
// Pango names come from each file's own name table; see ../shared/fonts/README.md.
const FONTS = {
  heading: { family: "Manrope ExtraLight, Bold", file: resolve(FONT_DIR, "manrope-latin-700-normal.ttf") },
  body: { family: "IBM Plex Sans, Regular", file: resolve(FONT_DIR, "ibm-plex-sans-latin-400-normal.ttf") },
};
const LOGO = resolve(HERE, "../shared/logos/lufox_horizontal_schwarz-blau.svg");
// Lufox palette (lufox-branding colors.md): surface-100, ink, ink-muted, line, brand blue.
const INK = "#15171C";
const INK_MUTED = "#3D4048";

function requiredText(value, field) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`OG image requires ${field}`);
  return value;
}

export function imageCards(skills) {
  const cards = [];
  for (const locale of ["en", "de"]) {
    const suffix = locale === "de" ? "-de" : "";
    cards.push({
      filename: `landing${suffix}.png`, locale,
      title: locale === "de" ? `${skills.length} Skill-Pakete` : `${skills.length} skill packages`,
      subtitle: locale === "de"
        ? "TYPO3, PHP, Go, Docker, Sicherheit und Dokumentation."
        : "TYPO3, PHP, Go, Docker, security and documentation.",
      category: "Agent Skills",
    });
    for (const skill of skills) {
      const descriptionField = locale === "de" ? "descriptionDe" : "descriptionEn";
      const categoryField = locale === "de" ? "categoryLabelDe" : "categoryLabelEn";
      cards.push({
        filename: `${skill.slug}${suffix}.png`, locale,
        title: requiredText(skill.displayName, `${skill.slug}.displayName`),
        subtitle: requiredText(skill[descriptionField], `${skill.slug}.${descriptionField}`),
        category: requiredText(skill[categoryField], `${skill.slug}.${categoryField}`),
      });
    }
  }
  return cards;
}

function escapeMarkup(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

async function fitText(value, { font, size, minSize = size, width, height, color }) {
  const text = String(value).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  async function render(candidate, fontSize) {
    const result = await sharp({ text: {
      text: `<span foreground="${color}">${escapeMarkup(candidate)}</span>`,
      font: `${font.family} ${fontSize}`, fontfile: font.file,
      width, wrap: "word-char", rgba: true, dpi: 72,
    } }).png().toBuffer({ resolveWithObject: true });
    return { png: result.data, text: candidate, size: fontSize, width: result.info.width, height: result.info.height };
  }

  function fits(candidate) {
    return candidate.height <= height && candidate.width <= width;
  }
  async function fitSize(fontSize) {
    const candidate = await render(text, fontSize);
    if (fits(candidate)) return candidate;
    return fontSize - 2 >= minSize ? fitSize(fontSize - 2) : null;
  }
  const rendered = await fitSize(size);
  if (rendered) return rendered;

  // Measure actual glyph layout rather than guessing a character count. Keep
  // a visible ellipsis when a long source description cannot fit at readable size.
  async function fitPrefix(low, high, best) {
    if (low > high) return best;
    const middle = Math.floor((low + high) / 2);
    const candidate = await render(text.slice(0, middle).trimEnd() + "…", minSize);
    return fits(candidate)
      ? fitPrefix(middle + 1, high, candidate)
      : fitPrefix(low, middle - 1, best);
  }
  let fitted = await fitPrefix(0, text.length, await render("…", minSize));
  const prefix = fitted.text.slice(0, -1);
  const wordEnd = prefix.lastIndexOf(" ");
  if (wordEnd > 0 && !/\s/.test(text[prefix.length] || "")) {
    fitted = await render(prefix.slice(0, wordEnd) + "…", minSize);
  }
  return fitted;
}

const BACKGROUND = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#F5F3EE"/>
  <rect width="1200" height="10" fill="#2563EB"/>
  <path d="M300.5 52V100" stroke="#15171C" stroke-opacity=".12"/>
  <rect x="64" y="164" width="12" height="12" rx="2" fill="#2563EB"/>
  <path d="M64 560H1136" stroke="#15171C" stroke-opacity=".12"/>
</svg>`);
let logo;

export async function renderCard(card) {
  // Horizontal logo at 52px height (about 208px wide), as on the hub's social images.
  logo ||= sharp(LOGO).resize({ height: 52 }).png().toBuffer();
  const overlays = [{ input: await logo, left: 64, top: 50 }];
  const layout = [];
  async function add(name, text, { left, top, maxWidth, maxHeight, font, size, minSize = size, color = INK }) {
    const layer = await fitText(text, { font, size, minSize, width: maxWidth, height: maxHeight, color });
    overlays.push({ input: layer.png, left, top });
    layout.push({ name, text: layer.text, left, top, width: layer.width, height: layer.height, maxWidth, maxHeight });
  }
  await add("marketplace", "Skills Marketplace", { left: 322, top: 60, maxWidth: 680, maxHeight: 34, font: FONTS.heading, size: 26 });
  await add("locale", card.locale.toUpperCase(), { left: 1084, top: 62, maxWidth: 52, maxHeight: 30, font: FONTS.body, size: 22, color: INK_MUTED });
  await add("category", card.category.toUpperCase(), { left: 88, top: 162, maxWidth: 856, maxHeight: 30, font: FONTS.body, size: 19, color: INK_MUTED });
  await add("title", card.title, { left: 64, top: 218, maxWidth: 1000, maxHeight: 176, font: FONTS.heading, size: 66, minSize: 48 });
  await add("subtitle", card.subtitle, { left: 64, top: 423, maxWidth: 1000, maxHeight: 104, font: FONTS.body, size: 26, color: INK_MUTED });
  await add("address", "netresearch.github.io/claude-code-marketplace", { left: 64, top: 583, maxWidth: 1040, maxHeight: 25, font: FONTS.body, size: 17, color: INK_MUTED });
  return { png: await sharp(BACKGROUND).composite(overlays).png({ compressionLevel: 9 }).toBuffer(), layout };
}

async function main() {
  const outDir = resolve(HERE, "../src/assets/og");
  const { default: skillsLoader } = await import("../src/_data/skills.js");
  const cards = imageCards(skillsLoader());
  mkdirSync(outDir, { recursive: true });
  // Each link finishes rendering and writing before the next one starts, so
  // the batch never holds 82 Sharp render pipelines or their PNGs in memory.
  await cards.reduce((previous, card) => previous.then(async () => {
    const { png } = await renderCard(card);
    writeFileSync(resolve(outDir, card.filename), png);
  }), Promise.resolve());
  console.log(`Rendered ${cards.length} EN/DE OG images to ${outDir}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
