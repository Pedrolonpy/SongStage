export const FONT_FAMILIES = [
  {
    id: 'inter',
    label: 'Inter (Sans limpia)',
    css: 'var(--font-inter), "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif',
  },
  {
    id: 'roboto',
    label: 'Roboto',
    css: 'var(--font-roboto), "Roboto", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'arial',
    label: 'Arial / Helvetica',
    css: 'Arial, Helvetica, sans-serif',
  },
  {
    id: 'georgia',
    label: 'Georgia (Serif)',
    css: 'Georgia, Cambria, "Times New Roman", serif',
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    css: 'var(--font-jetbrains-mono), "JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
];

const FONT_MAP = new Map(FONT_FAMILIES.map((f) => [f.id, f]));

export const DEFAULT_GLOBAL_APPEARANCE = {
  screenFont: 'inter',
  screenLyricColor: '#f9fafb',
  screenChordColor: '#4db0ff',
  pdfFont: 'inter',
  pdfLyricColor: '#111827',
  pdfChordColor: '#0369a1',
};

export const SCREEN_LYRIC_PRESETS = [
  { color: '#f9fafb', label: 'Blanco' },
  { color: '#e5e7eb', label: 'Gris claro' },
  { color: '#fef3c7', label: 'Crema' },
  { color: '#dbeafe', label: 'Azul hielo' },
];

export const SCREEN_CHORD_PRESETS = [
  { color: '#4db0ff', label: 'Azul' },
  { color: '#facc15', label: 'Dorado' },
  { color: '#34d399', label: 'Menta' },
  { color: '#fb7185', label: 'Coral' },
  { color: '#ffffff', label: 'Blanco' },
];

export const PDF_LYRIC_PRESETS = [
  { color: '#111827', label: 'Carbón' },
  { color: '#000000', label: 'Negro puro' },
  { color: '#1f2937', label: 'Gris oscuro' },
  { color: '#334155', label: 'Pizarra' },
];

export const PDF_CHORD_PRESETS = [
  { color: '#0369a1', label: 'Azul clásico' },
  { color: '#111827', label: 'Negro' },
  { color: '#b91c1c', label: 'Rojo' },
  { color: '#b45309', label: 'Ámbar' },
  { color: '#1d4ed8', label: 'Azul rey' },
];

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function validFont(value) {
  return typeof value === 'string' && FONT_MAP.has(value) ? value : null;
}

function validColor(value) {
  return typeof value === 'string' && HEX_COLOR.test(value.trim()) ? value.trim() : null;
}

export function fontCssFor(fontId) {
  return (FONT_MAP.get(fontId) ?? FONT_FAMILIES[0]).css;
}

export function parseGlobalAppearance(raw) {
  if (!raw) return { ...DEFAULT_GLOBAL_APPEARANCE };
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== 'object') return { ...DEFAULT_GLOBAL_APPEARANCE };
    return {
      screenFont: validFont(obj.screenFont) ?? DEFAULT_GLOBAL_APPEARANCE.screenFont,
      screenLyricColor: validColor(obj.screenLyricColor) ?? DEFAULT_GLOBAL_APPEARANCE.screenLyricColor,
      screenChordColor: validColor(obj.screenChordColor) ?? DEFAULT_GLOBAL_APPEARANCE.screenChordColor,
      pdfFont: validFont(obj.pdfFont) ?? DEFAULT_GLOBAL_APPEARANCE.pdfFont,
      pdfLyricColor: validColor(obj.pdfLyricColor) ?? DEFAULT_GLOBAL_APPEARANCE.pdfLyricColor,
      pdfChordColor: validColor(obj.pdfChordColor) ?? DEFAULT_GLOBAL_APPEARANCE.pdfChordColor,
    };
  } catch {
    return { ...DEFAULT_GLOBAL_APPEARANCE };
  }
}

export function parseSongAppearance(raw) {
  if (!raw) return null;
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== 'object') return null;
    const cleaned = {};
    const fields = [
      ['screenFont', validFont],
      ['screenLyricColor', validColor],
      ['screenChordColor', validColor],
      ['pdfFont', validFont],
      ['pdfLyricColor', validColor],
      ['pdfChordColor', validColor],
    ];
    for (const [key, validator] of fields) {
      const val = validator(obj[key]);
      if (val) cleaned[key] = val;
    }
    return Object.keys(cleaned).length > 0 ? cleaned : null;
  } catch {
    return null;
  }
}

/**
 * Resolves effective screen & PDF typography/colors: per-song override takes precedence
 * over global defaults.
 */
export function resolveAppearance(globalRaw, songRaw) {
  const global = parseGlobalAppearance(globalRaw);
  const override = parseSongAppearance(songRaw);

  const screenFont = override?.screenFont ?? global.screenFont;
  const screenLyricColor = override?.screenLyricColor ?? global.screenLyricColor;
  const screenChordColor = override?.screenChordColor ?? global.screenChordColor;
  const pdfFont = override?.pdfFont ?? global.pdfFont;
  const pdfLyricColor = override?.pdfLyricColor ?? global.pdfLyricColor;
  const pdfChordColor = override?.pdfChordColor ?? global.pdfChordColor;

  return {
    screenFont,
    screenFontCss: fontCssFor(screenFont),
    screenLyricColor,
    screenChordColor,
    pdfFont,
    pdfFontCss: fontCssFor(pdfFont),
    pdfLyricColor,
    pdfChordColor,
    hasOverride: Boolean(override),
    override: override ?? {},
    global,
  };
}
