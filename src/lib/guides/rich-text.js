/**
 * Rich-text sanitization and structured block parsing for the "Reflexión" field
 * in Guía de Dirección de Culto. Pure JS (zero DOM dependency) so it works in
 * Node unit tests, React preview, and jsPDF vector export.
 */

export const REFLECTION_TEXT_COLORS = [
  { hex: '#1F2937', label: 'Negro' },
  { hex: '#12222A', label: 'Azul marino' },
  { hex: '#B48900', label: 'Dorado oscuro' },
  { hex: '#DC2626', label: 'Rojo acento' },
  { hex: '#15803D', label: 'Verde' },
];

export const REFLECTION_HIGHLIGHT_COLORS = [
  { hex: '#FEF08A', label: 'Amarillo pálido' },
  { hex: '#DBEAFE', label: 'Celeste suave' },
];

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_COLOR_RE = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/i;

export function normalizeHexColor(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed === 'transparent' || trimmed === 'none' || trimmed === 'inherit') return null;

  if (HEX_COLOR_RE.test(trimmed)) {
    if (trimmed.length === 4) {
      const r = trimmed[1];
      const g = trimmed[2];
      const b = trimmed[3];
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }
    return trimmed.toUpperCase();
  }

  const rgb = trimmed.match(RGB_COLOR_RE);
  if (rgb) {
    const r = Math.min(255, Math.max(0, Number(rgb[1])));
    const g = Math.min(255, Math.max(0, Number(rgb[2])));
    const b = Math.min(255, Math.max(0, Number(rgb[3])));
    const toHex = (n) => n.toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  return null;
}

export function hexToRgbTuple(hex, fallback = [55, 65, 81]) {
  const norm = normalizeHexColor(hex);
  if (!norm) return fallback;
  return [
    parseInt(norm.slice(1, 3), 16),
    parseInt(norm.slice(3, 5), 16),
    parseInt(norm.slice(5, 7), 16),
  ];
}

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decodeHtmlEntities(text = '') {
  return String(text)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function extractInlineStyles(attrStr = '') {
  const result = { color: null, highlight: null, bold: false, italic: false };
  const styleMatch = attrStr.match(/style\s*=\s*["']([^"']*)["']/i);
  if (styleMatch) {
    const decls = styleMatch[1].split(';');
    for (const decl of decls) {
      const idx = decl.indexOf(':');
      if (idx === -1) continue;
      const prop = decl.slice(0, idx).trim().toLowerCase();
      const val = decl.slice(idx + 1).trim();
      if (prop === 'color') {
        const hex = normalizeHexColor(val);
        if (hex) result.color = hex;
      } else if (prop === 'background-color' || prop === 'background') {
        const hex = normalizeHexColor(val);
        if (hex && hex !== '#FFFFFF') result.highlight = hex;
      } else if (prop === 'font-weight') {
        if (val === 'bold' || Number(val) >= 600) result.bold = true;
      } else if (prop === 'font-style') {
        if (val === 'italic') result.italic = true;
      }
    }
  }
  const colorAttr = attrStr.match(/\bcolor\s*=\s*["']([^"']*)["']/i);
  if (colorAttr && !result.color) {
    const hex = normalizeHexColor(colorAttr[1]);
    if (hex) result.color = hex;
  }
  return result;
}

export function isRichHtml(raw = '') {
  if (!raw || typeof raw !== 'string') return false;
  return /<\/?(p|div|br|strong|b|em|i|ul|ol|li|span|mark|font)\b[^>]*>/i.test(raw);
}

/**
 * Strips any unsafe tags/attributes and converts legacy plain text into clean HTML.
 */
export function sanitizeReflectionHtml(raw = '') {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  if (!isRichHtml(trimmed)) {
    return trimmed
      .split(/\r?\n/)
      .map((line) => (line.trim() ? `<p>${escapeHtml(line)}</p>` : '<p><br></p>'))
      .join('');
  }

  // Strip script/style/iframe blocks completely
  const noDangerous = trimmed
    .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  const ALLOWED = new Set(['p', 'div', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'span', 'mark', 'font']);
  const tokens = noDangerous.split(/(<[^>]+>)/g);
  const out = [];

  for (const tok of tokens) {
    if (!tok) continue;
    if (!tok.startsWith('<')) {
      out.push(escapeHtml(decodeHtmlEntities(tok)));
      continue;
    }

    const match = tok.match(/^<\s*(\/?)\s*([a-z0-9]+)([\s\S]*?)(\/?)\s*>$/i);
    if (!match) continue;
    const isClose = match[1] === '/';
    const rawTag = match[2].toLowerCase();
    const attrs = match[3] || '';

    if (!ALLOWED.has(rawTag)) continue;

    if (rawTag === 'br') {
      if (!isClose) out.push('<br>');
      continue;
    }

    // Normalize <b> -> <strong>, <i> -> <em>, <font> -> <span>
    const tag =
      rawTag === 'b'
        ? 'strong'
        : rawTag === 'i'
          ? 'em'
          : rawTag === 'font'
            ? 'span'
            : rawTag;

    if (isClose) {
      out.push(`</${tag}>`);
      continue;
    }

    if (tag === 'span' || tag === 'mark') {
      const styles = extractInlineStyles(attrs);
      const css = [];
      if (styles.color) css.push(`color:${styles.color}`);
      if (styles.highlight) css.push(`background-color:${styles.highlight}`);
      else if (tag === 'mark') css.push('background-color:#FEF08A');
      if (styles.bold) css.push('font-weight:700');
      if (styles.italic) css.push('font-style:italic');
      out.push(css.length > 0 ? `<${tag} style="${css.join(';')}">` : `<${tag}>`);
    } else {
      out.push(`<${tag}>`);
    }
  }

  return out.join('');
}

export function stripReflectionHtml(raw = '') {
  if (!raw || typeof raw !== 'string') return '';
  if (!isRichHtml(raw)) return raw.trim();
  const blocks = parseReflectionBlocks(raw);
  return blocks
    .map((b) => {
      const text = b.runs.map((r) => r.text).join('').trim();
      if (b.kind === 'ul') return `• ${text}`;
      if (b.kind === 'ol') return `${b.index}. ${text}`;
      return text;
    })
    .filter(Boolean)
    .join('\n');
}

/**
 * Parses plain text or sanitized HTML into structured blocks + styled text runs
 * suitable for accurate word-wrapped rendering in jsPDF.
 *
 * Returns: Array<{
 *   kind: 'paragraph' | 'ul' | 'ol',
 *   index: number,
 *   runs: Array<{ text: string, bold: boolean, italic: boolean, color: string | null, highlight: string | null }>
 * }>
 */
export function parseReflectionBlocks(raw = '') {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return [];

  const html = sanitizeReflectionHtml(raw);
  const tokens = html.split(/(<[^>]+>)/g);

  const blocks = [];
  let currentBlock = null;
  const listStack = []; // [{ type: 'ul' | 'ol', count: number }]
  const styleStack = [{ bold: false, italic: false, color: null, highlight: null }];

  const currentStyle = () => styleStack[styleStack.length - 1];

  const pushRun = (text) => {
    if (!text) return;
    if (!currentBlock) {
      currentBlock = { kind: 'paragraph', index: 0, runs: [] };
    }
    const st = currentStyle();
    const prev = currentBlock.runs[currentBlock.runs.length - 1];
    if (
      prev &&
      prev.bold === st.bold &&
      prev.italic === st.italic &&
      prev.color === st.color &&
      prev.highlight === st.highlight
    ) {
      prev.text += text;
    } else {
      currentBlock.runs.push({
        text,
        bold: st.bold,
        italic: st.italic,
        color: st.color,
        highlight: st.highlight,
      });
    }
  };

  const flushBlock = (keepEmpty = false) => {
    if (!currentBlock) return;
    const hasText = currentBlock.runs.some((r) => r.text.trim().length > 0);
    if (hasText || keepEmpty) {
      blocks.push(currentBlock);
    }
    currentBlock = null;
  };

  for (const tok of tokens) {
    if (!tok) continue;
    if (!tok.startsWith('<')) {
      const decoded = decodeHtmlEntities(tok).replace(/\r?\n+/g, ' ');
      if (decoded) pushRun(decoded);
      continue;
    }

    const match = tok.match(/^<\s*(\/?)\s*([a-z0-9]+)([\s\S]*?)(\/?)\s*>$/i);
    if (!match) continue;
    const isClose = match[1] === '/';
    const tag = match[2].toLowerCase();
    const attrs = match[3] || '';

    if (tag === 'br') {
      flushBlock(false);
      continue;
    }

    if (tag === 'ul' || tag === 'ol') {
      if (!isClose) {
        flushBlock(false);
        listStack.push({ type: tag, count: 0 });
      } else {
        flushBlock(false);
        listStack.pop();
      }
      continue;
    }

    if (tag === 'li') {
      if (!isClose) {
        flushBlock(false);
        const top = listStack[listStack.length - 1];
        if (top) {
          top.count += 1;
          currentBlock = { kind: top.type, index: top.count, runs: [] };
        } else {
          currentBlock = { kind: 'ul', index: 1, runs: [] };
        }
      } else {
        flushBlock(false);
      }
      continue;
    }

    if (tag === 'p' || tag === 'div') {
      if (!isClose) {
        if (currentBlock && currentBlock.kind === 'paragraph') {
          flushBlock(false);
        }
        if (!currentBlock) {
          currentBlock = { kind: 'paragraph', index: 0, runs: [] };
        }
      } else {
        flushBlock(false);
      }
      continue;
    }

    // Inline formatting tags
    if (tag === 'strong' || tag === 'b' || tag === 'em' || tag === 'i' || tag === 'span' || tag === 'mark') {
      if (!isClose) {
        const base = currentStyle();
        const next = { ...base };
        if (tag === 'strong' || tag === 'b') next.bold = true;
        if (tag === 'em' || tag === 'i') next.italic = true;
        if (tag === 'mark') next.highlight = '#FEF08A';
        if (tag === 'span' || tag === 'mark') {
          const parsed = extractInlineStyles(attrs);
          if (parsed.bold) next.bold = true;
          if (parsed.italic) next.italic = true;
          if (parsed.color) next.color = parsed.color;
          if (parsed.highlight) next.highlight = parsed.highlight;
        }
        styleStack.push(next);
      } else if (styleStack.length > 1) {
        styleStack.pop();
      }
    }
  }

  flushBlock(false);
  return blocks;
}
