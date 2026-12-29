/** One colour and one repeating motif per trade, the same in every theme. */
export interface CategoryStyle {
  fill: string;
  text: string;
  /** SVG path drawn on a 40 x 40 repeating tile. */
  motif: string;
}

/** Keyed by the first word, so "Textiles" and "Textiles & Apparel" match. */
const STYLES: Record<string, CategoryStyle> = {
  Packaging: {
    fill: "#F2A93B",
    text: "#2A1600",
    motif: "M20 4 34 12V28L20 36 6 28V12ZM6 12 20 20 34 12M20 20V36",
  },
  Textiles: {
    fill: "#B3124F",
    text: "#FFFFFF",
    motif: "M0 6H24M0 14H24M26 0V20M34 0V20M16 26H40M16 34H40M4 20V40M12 20V40",
  },
  Financial: {
    fill: "#6A2C70",
    text: "#FFFFFF",
    motif:
      "M20 5A15 15 0 1 0 20 35 15 15 0 1 0 20 5M20 13A7 7 0 1 0 20 27 7 7 0 1 0 20 13",
  },
  Logistics: {
    fill: "#B93A1E",
    text: "#FFFFFF",
    motif: "M4 4 18 20 4 36M22 4 36 20 22 36",
  },
  Manufacturing: {
    fill: "#36454F",
    text: "#FFFFFF",
    motif: "M12 4H28L36 20 28 36H12L4 20ZM20 13A7 7 0 1 0 20 27 7 7 0 1 0 20 13",
  },
  Food: {
    fill: "#4F6B16",
    text: "#FFFFFF",
    motif: "M20 20C8 16 8 6 20 2 32 6 32 16 20 20 32 24 32 34 20 38 8 34 8 24 20 20",
  },
  IT: {
    fill: "#1F4E9E",
    text: "#FFFFFF",
    motif: "M10 5A5 5 0 1 0 10 15 5 5 0 1 0 10 5M30 25A5 5 0 1 0 30 35 5 5 0 1 0 30 25",
  },
  Construction: {
    fill: "#7D4427",
    text: "#FFFFFF",
    motif: "M4 38V18A16 16 0 0 1 36 18V38M12 38V20A8 8 0 0 1 28 20V38",
  },
  Healthcare: {
    fill: "#0B6B63",
    text: "#FFFFFF",
    motif: "M15 6H25V15H34V25H25V34H15V25H6V15H15Z",
  },
  Renewable: {
    fill: "#D3E05A",
    text: "#1F2600",
    motif:
      "M20 13A7 7 0 1 0 20 27 7 7 0 1 0 20 13M20 3V8M20 32V37M3 20H8M32 20H37M8 8 11.5 11.5M28.5 28.5 32 32M8 32 11.5 28.5M28.5 11.5 32 8",
  },
};

const FALLBACKS = Object.values(STYLES);

/** Unknown categories always get the same style, picked from their name. */
export function categoryStyle(category: string): CategoryStyle {
  const known = STYLES[category.split(" ")[0]];
  if (known) return known;
  let hash = 0;
  for (const char of category) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return FALLBACKS[hash % FALLBACKS.length];
}