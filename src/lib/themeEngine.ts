/**
 * Theme engine. A theme is a small JSON document of design tokens. Every value is validated and clamped here
 * before it is turned into CSS, so an invalid or hostile value can never break (or inject code into) the website.
 */
export const COLOR_KEYS = [
  { key: 'primary', label: 'Primary (electric blue)', group: 'Brand' },
  { key: 'secondary', label: 'Secondary (cyan)', group: 'Brand' },
  { key: 'accent', label: 'Accent (gold)', group: 'Brand' },
  { key: 'accent_light', label: 'Accent, light', group: 'Brand' },
  { key: 'accent_dark', label: 'Accent, dark', group: 'Brand' },
  { key: 'bg', label: 'Page background', group: 'Surfaces' },
  { key: 'bg_alt', label: 'Alternate section background', group: 'Surfaces' },
  { key: 'card', label: 'Card background', group: 'Surfaces' },
  { key: 'header_bg', label: 'Header background', group: 'Surfaces' },
  { key: 'footer_bg', label: 'Footer background', group: 'Surfaces' },
  { key: 'heading', label: 'Heading text', group: 'Text' },
  { key: 'text', label: 'Body text', group: 'Text' },
  { key: 'muted', label: 'Muted text', group: 'Text' },
  { key: 'border', label: 'Borders', group: 'Lines' },
  { key: 'button_text', label: 'Button text', group: 'Buttons' },
  { key: 'button_hover', label: 'Button hover', group: 'Buttons' },
] as const;
export type ColorKey = (typeof COLOR_KEYS)[number]['key'];

export const FONT_STACKS: Record<string, { label: string; stack: string }> = {
  system: { label: 'System sans-serif', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" },
  modern: { label: 'Modern (Trebuchet)', stack: "'Trebuchet MS', 'Segoe UI', Tahoma, sans-serif" },
  humanist: { label: 'Humanist (Verdana)', stack: 'Verdana, Geneva, Tahoma, sans-serif' },
  serif: { label: 'Classic serif', stack: "'Times New Roman', Times, 'Liberation Serif', serif" },
  georgia: { label: 'Georgia serif', stack: "Georgia, 'Times New Roman', serif" },
  mono: { label: 'Monospace', stack: "ui-monospace, 'Courier New', monospace" },
};

export interface ThemeTokens {
  colors: Record<ColorKey, string>;
  typography: { font_sans: string; font_brand: string; base_size: number; line_height: number; heading_weight: number; letter_spacing: number };
  layout: { container: number; radius: number; section_space: number; glass_blur: number; glass_opacity: number; shadow: number; header_opacity: number };
}

export const DEFAULT_TOKENS: ThemeTokens = {
  colors: {
    primary: '#1f6bff', secondary: '#22d3ee', accent: '#e2b24a', accent_light: '#f5d98a', accent_dark: '#a47a1c',
    bg: '#030712', bg_alt: '#060d20', card: '#0e1d44', text: '#c3cbe0', heading: '#f6f8ff', muted: '#8b95b2', border: '#1b2a55',
    button_text: '#0b1020', button_hover: '#f5d98a', header_bg: '#030712', footer_bg: '#060d1f',
  },
  typography: { font_sans: 'system', font_brand: 'serif', base_size: 16, line_height: 1.6, heading_weight: 700, letter_spacing: 0 },
  layout: { container: 1200, radius: 1, section_space: 5, glass_blur: 14, glass_opacity: 58, shadow: 38, header_opacity: 86 },
};

export const NUMBER_LIMITS: Record<string, { min: number; max: number; step: number; label: string; unit: string }> = {
  base_size: { min: 14, max: 20, step: 1, label: 'Base font size', unit: 'px' },
  line_height: { min: 1.3, max: 2, step: 0.05, label: 'Line height', unit: '' },
  heading_weight: { min: 500, max: 900, step: 100, label: 'Heading weight', unit: '' },
  letter_spacing: { min: -0.05, max: 0.3, step: 0.01, label: 'Letter spacing', unit: 'em' },
  container: { min: 960, max: 1440, step: 20, label: 'Container width', unit: 'px' },
  radius: { min: 0, max: 2, step: 0.1, label: 'Corner roundness', unit: 'x' },
  section_space: { min: 2, max: 8, step: 0.5, label: 'Section spacing', unit: 'rem' },
  glass_blur: { min: 0, max: 30, step: 1, label: 'Glass blur', unit: 'px' },
  glass_opacity: { min: 10, max: 100, step: 1, label: 'Glass opacity', unit: '%' },
  shadow: { min: 0, max: 80, step: 1, label: 'Shadow strength', unit: '%' },
  header_opacity: { min: 40, max: 100, step: 1, label: 'Header opacity', unit: '%' },
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const clamp = (n: unknown, min: number, max: number, fallback: number): number => {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
};
const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});

/** Merge unknown JSON with the defaults. Invalid values fall back to the default instead of breaking the site. */
export function normalizeTokens(raw: unknown): ThemeTokens {
  const r = obj(raw);
  const c = obj(r.colors);
  const t = obj(r.typography);
  const l = obj(r.layout);
  const colors = { ...DEFAULT_TOKENS.colors };
  for (const { key } of COLOR_KEYS) {
    const v = c[key];
    if (typeof v === 'string' && HEX.test(v)) colors[key] = v.toLowerCase();
  }
  const lim = NUMBER_LIMITS;
  const d = DEFAULT_TOKENS;
  const pickFont = (v: unknown, fb: string) => (typeof v === 'string' && v in FONT_STACKS ? v : fb);
  return {
    colors,
    typography: {
      font_sans: pickFont(t.font_sans, d.typography.font_sans),
      font_brand: pickFont(t.font_brand, d.typography.font_brand),
      base_size: clamp(t.base_size, lim.base_size.min, lim.base_size.max, d.typography.base_size),
      line_height: clamp(t.line_height, lim.line_height.min, lim.line_height.max, d.typography.line_height),
      heading_weight: clamp(t.heading_weight, lim.heading_weight.min, lim.heading_weight.max, d.typography.heading_weight),
      letter_spacing: clamp(t.letter_spacing, lim.letter_spacing.min, lim.letter_spacing.max, d.typography.letter_spacing),
    },
    layout: {
      container: clamp(l.container, lim.container.min, lim.container.max, d.layout.container),
      radius: clamp(l.radius, lim.radius.min, lim.radius.max, d.layout.radius),
      section_space: clamp(l.section_space, lim.section_space.min, lim.section_space.max, d.layout.section_space),
      glass_blur: clamp(l.glass_blur, lim.glass_blur.min, lim.glass_blur.max, d.layout.glass_blur),
      glass_opacity: clamp(l.glass_opacity, lim.glass_opacity.min, lim.glass_opacity.max, d.layout.glass_opacity),
      shadow: clamp(l.shadow, lim.shadow.min, lim.shadow.max, d.layout.shadow),
      header_opacity: clamp(l.header_opacity, lim.header_opacity.min, lim.header_opacity.max, d.layout.header_opacity),
    },
  };
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rgba = (hex: string, alpha: number): string => {
  const [r, g, b] = rgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.round(alpha * 1000) / 1000})`;
};
const mix = (a: string, b: string): string => {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const h = (x: number) => Math.round(x).toString(16).padStart(2, '0');
  return `#${h((r1 + r2) / 2)}${h((g1 + g2) / 2)}${h((b1 + b2) / 2)}`;
};
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Human-readable problems. Errors block publishing, warnings only advise. */
export function checkTokens(t: ThemeTokens): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const c = t.colors;
  if (contrastRatio(c.text, c.bg) < 3) errors.push('Body text is almost invisible on the page background. Choose colours with more contrast.');
  else if (contrastRatio(c.text, c.bg) < 4.5) warnings.push('Body text contrast is below the recommended 4.5:1.');
  if (contrastRatio(c.heading, c.bg) < 3) errors.push('Headings are almost invisible on the page background.');
  if (contrastRatio(c.button_text, c.accent) < 3) warnings.push('Button text is hard to read on the accent colour.');
  if (contrastRatio(c.text, c.card) < 3) warnings.push('Body text is hard to read on cards.');
  return { errors, warnings };
}

const gradGold = (c: ThemeTokens['colors']) => `linear-gradient(135deg, ${c.accent_light} 0%, ${c.accent} 38%, ${c.accent_dark} 70%, ${c.accent_light} 100%)`;

/** CSS variable values (also used to preview a theme inside a box without touching the real page). */
export function themeVars(t: ThemeTokens): Record<string, string> {
  const c = t.colors;
  const r = t.layout.radius;
  return {
    '--c-blue': c.primary, '--c-cyan': c.secondary, '--c-gold': c.accent, '--c-gold-300': c.accent_light, '--c-gold-700': c.accent_dark,
    '--c-navy-950': c.bg, '--c-navy-900': c.bg_alt, '--c-navy-800': c.card,
    '--surface-0': c.bg, '--surface-1': c.bg_alt, '--surface-2': mix(c.bg_alt, c.card), '--surface-3': c.card,
    '--c-text': c.text, '--c-white': c.heading, '--c-muted': c.muted, '--line': c.border,
    '--glass-bg': rgba(c.card, t.layout.glass_opacity / 100), '--glass-border': rgba(c.border, 0.9), '--glass-blur': `${t.layout.glass_blur}px`,
    '--container': `${t.layout.container}px`,
    '--radius-sm': `${Math.round(10 * r)}px`, '--radius-md': `${Math.round(18 * r)}px`, '--radius-lg': `${Math.round(28 * r)}px`,
    '--shadow-1': `0 12px 34px rgba(0, 0, 0, ${(t.layout.shadow / 100).toFixed(2)})`,
    '--grad-gold': gradGold(c), '--grad-blue': `linear-gradient(135deg, ${c.secondary} 0%, ${c.primary} 100%)`,
    '--font-sans': (FONT_STACKS[t.typography.font_sans] ?? FONT_STACKS.system!).stack,
    '--font-brand': (FONT_STACKS[t.typography.font_brand] ?? FONT_STACKS.serif!).stack,
  };
}

/** The stylesheet injected into the public site. Built only from validated tokens. */
export function themeCss(raw: ThemeTokens): string {
  const t = normalizeTokens(raw);
  const vars = Object.entries(themeVars(t)).map(([k, v]) => `${k}:${v}`).join(';');
  const c = t.colors;
  return [
    `:root{${vars}}`,
    `html{font-size:${t.typography.base_size}px}`,
    `body{line-height:${t.typography.line_height}}`,
    `h1,h2,h3,h4{font-weight:${t.typography.heading_weight};letter-spacing:${t.typography.letter_spacing}em}`,
    `.section{padding-block:${t.layout.section_space}rem}`,
    `.nav{background:${rgba(c.header_bg, t.layout.header_opacity / 100)}}`,
    `.footer{background:${c.footer_bg}}`,
    `.btn--primary{color:${c.button_text}}`,
    `.btn--primary:hover{background:${c.button_hover}}`,
  ].join('\n');
}
