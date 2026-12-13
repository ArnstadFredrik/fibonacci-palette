// Fibonacci-palett fargemotor. Ingen eksterne avhengigheter.

/** Fibonacci-verdibanken brukt i metoden (fra Instagram-reellen). */
export const FIB: number[] = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144];

/** Fibonacci-prosenter brukt som snarvei for S/B-sliders. */
export const FIB_PERCENTS: number[] = [13, 21, 34, 55, 70, 81, 89, 100];

/** Golden angle-tilnærming fra reellen: roter hue med 144°. */
export const GOLDEN_ANGLE = 144;

/** Den ekte golden angle-vinkelen (ca. 137,5°). */
export const TRUE_GOLDEN_ANGLE = 137.5;

/** Id-er for alle palettmetodene. */
export type PaletteMethodId =
	| 'fibonacci'
	| 'goldenAngle'
	| 'complementary'
	| 'splitComplementary'
	| 'analogous'
	| 'triadic'
	| 'tetradic'
	| 'monochromatic';

export interface PaletteMethod {
	id: PaletteMethodId;
	/** Norsk visningsnavn */
	label: string;
	/** Kort norsk beskrivelse av metoden */
	beskrivelse: string;
	/** Hue-offsets og eventuelle S/L-avvik fra standardbanken */
	recipe: Partial<Record<RoleName, Partial<RoleAdjust>>>;
}

/**
 * Klassiske fargeteori-metoder. Metoden bestemmer hue-familien;
 * rollene (Primary/Text/Background/...) beholder funksjonen sin,
 * og Text↔Background kontrastjusteres alltid automatisk.
 */
export const PALETTE_METHODS: PaletteMethod[] = [
	{
		id: 'fibonacci',
		label: 'Fibonacci',
		beskrivelse: 'Hue roteres i Fibonacci-grader (golden angle +144°), S/L fra Fibonacci-prosentene.',
		recipe: {}
	},
	{
		id: 'goldenAngle',
		label: 'Golden angle',
		beskrivelse: 'Hue roteres 137,5° per trinn — jevn spredning rundt hele fargesirkelen.',
		recipe: {
			Primary: { hueOffset: 0 },
			Text: { hueOffset: TRUE_GOLDEN_ANGLE },
			Background: { hueOffset: TRUE_GOLDEN_ANGLE * 2 },
			Accent: { hueOffset: TRUE_GOLDEN_ANGLE * 3 },
			Muted: { hueOffset: TRUE_GOLDEN_ANGLE * 4 },
			Surface: { hueOffset: TRUE_GOLDEN_ANGLE * 5 }
		}
	},
	{
		id: 'complementary',
		label: 'Komplementær',
		beskrivelse: 'Aksenten ligger rett overfor basen (+180°); tekst og bakgrunn nøytraliseres.',
		recipe: {
			Text: { hueOffset: 0, s: 13 },
			Background: { hueOffset: 0, s: 8 },
			Accent: { hueOffset: 180 },
			Muted: { hueOffset: 180, s: 21 }
		}
	},
	{
		id: 'splitComplementary',
		label: 'Splittkomplementær',
		beskrivelse: 'Aksent +150° og dempet +210° — kontrast uten komplementærens spenning.',
		recipe: {
			Accent: { hueOffset: 150 },
			Muted: { hueOffset: 210 }
		}
	},
	{
		id: 'analogous',
		label: 'Analog',
		beskrivelse: 'Nabofarger på fargesirkelen (±30°) — rolig og harmonisk.',
		recipe: {
			Accent: { hueOffset: 30 },
			Muted: { hueOffset: -30 },
			Surface: { hueOffset: 15 }
		}
	},
	{
		id: 'triadic',
		label: 'Triadisk',
		beskrivelse: 'Tre farger jevnt fordelt: +120° og +240° rundt basen.',
		recipe: {
			Accent: { hueOffset: 120 },
			Muted: { hueOffset: 240 }
		}
	},
	{
		id: 'tetradic',
		label: 'Tetradisk',
		beskrivelse: 'Fire farger i kvadrat: +90°, +180° og +270° rundt basen.',
		recipe: {
			Accent: { hueOffset: 90 },
			Muted: { hueOffset: 180 },
			Surface: { hueOffset: 270 }
		}
	},
	{
		id: 'monochromatic',
		label: 'Monokrom',
		beskrivelse: 'Én hue, variasjon kun i metning og lysstyrke (Fibonacci-prosentene).',
		recipe: {
			Text: { hueOffset: 0 },
			Background: { hueOffset: 0 },
			Accent: { hueOffset: 0 },
			Muted: { hueOffset: 0 },
			Surface: { hueOffset: 0 }
		}
	}
];

export const DEFAULT_METHOD: PaletteMethodId = 'fibonacci';

export function methodById(id: PaletteMethodId): PaletteMethod {
	const m = PALETTE_METHODS.find((x) => x.id === id);
	if (!m) throw new Error(`Ukjent palettmetode: ${id}`);
	return m;
}

export interface Rgb {
	r: number;
	g: number;
	b: number;
}
export interface Hsl {
	h: number;
	s: number;
	l: number;
}
export interface Oklch {
	l: number;
	c: number;
	h: number;
}

export type RoleName = 'Primary' | 'Text' | 'Background' | 'Accent' | 'Muted' | 'Surface';

export interface Swatch {
	role: RoleName;
	hex: string;
	rgb: Rgb;
	hsl: Hsl;
	oklch: Oklch;
}

export interface Palette {
	input: string;
	primary: Swatch;
	text: Swatch;
	background: Swatch;
	accent: Swatch;
	muted: Swatch;
	surface: Swatch;
	/** WCAG-kontrast Text↔Background */
	textContrast: number;
	/** Kontrast før automatisk justering (hvis den ble utført) */
	textContrastOriginal: number;
	textContrastFixed: boolean;
}

export const ROLE_ORDER: RoleName[] = [
	'Primary',
	'Text',
	'Background',
	'Accent',
	'Muted',
	'Surface'
];

/* ------------------------------------------------------------------ */
/* Konverteringer                                                      */
/* ------------------------------------------------------------------ */

export function clamp(v: number, min = 0, max = 100): number {
	return Math.min(max, Math.max(min, v));
}

export function hexToRgb(hex: string): Rgb {
	let h = hex.trim().replace(/^#/, '');
	if (h.length === 3) h = h.split('').map((c) => c + c).join('');
	if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Ugyldig hex-farge: ${hex}`);
	return {
		r: parseInt(h.slice(0, 2), 16),
		g: parseInt(h.slice(2, 4), 16),
		b: parseInt(h.slice(4, 6), 16)
	};
}

export function rgbToHex({ r, g, b }: Rgb): string {
	const to = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
	return `#${to(r)}${to(g)}${to(b)}`.toLowerCase();
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
	const rn = r / 255,
		gn = g / 255,
		bn = b / 255;
	const max = Math.max(rn, gn, bn),
		min = Math.min(rn, gn, bn);
	const d = max - min;
	let h = 0;
	if (d !== 0) {
		if (max === rn) h = ((gn - bn) / d) % 6;
		else if (max === gn) h = (bn - rn) / d + 2;
		else h = (rn - gn) / d + 4;
		h *= 60;
		if (h < 0) h += 360;
	}
	const l = (max + min) / 2;
	const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
	return { h, s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: Hsl): Rgb {
	const hn = ((h % 360) + 360) % 360;
	const sn = clamp(s) / 100;
	const ln = clamp(l) / 100;
	const c = (1 - Math.abs(2 * ln - 1)) * sn;
	const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
	const m = ln - c / 2;
	let r = 0,
		g = 0,
		b = 0;
	if (hn < 60) [r, g, b] = [c, x, 0];
	else if (hn < 120) [r, g, b] = [x, c, 0];
	else if (hn < 180) [r, g, b] = [0, c, x];
	else if (hn < 240) [r, g, b] = [0, x, c];
	else if (hn < 300) [r, g, b] = [x, 0, c];
	else [r, g, b] = [c, 0, x];
	return {
		r: Math.round((r + m) * 255),
		g: Math.round((g + m) * 255),
		b: Math.round((b + m) * 255)
	};
}

export function hexToHsl(hex: string): Hsl {
	return rgbToHsl(hexToRgb(hex));
}

export function hslToHex(hsl: Hsl): string {
	return rgbToHex(hslToRgb(hsl));
}

/* ------------------------------------------------------------------ */
/* WCAG-kontrast                                                       */
/* ------------------------------------------------------------------ */

function channelToLinear(c: number): number {
	const cn = c / 255;
	return cn <= 0.04045 ? cn / 12.92 : Math.pow((cn + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(rgb: Rgb): number {
	return (
		0.2126 * channelToLinear(rgb.r) +
		0.7152 * channelToLinear(rgb.g) +
		0.0722 * channelToLinear(rgb.b)
	);
}

export function contrastRatio(a: string | Rgb, b: string | Rgb): number {
	const la = relativeLuminance(typeof a === 'string' ? hexToRgb(a) : a);
	const lb = relativeLuminance(typeof b === 'string' ? hexToRgb(b) : b);
	const hi = Math.max(la, lb),
		lo = Math.min(la, lb);
	return (hi + 0.05) / (lo + 0.05);
}

/* ------------------------------------------------------------------ */
/* OKLCH                                                               */
/* ------------------------------------------------------------------ */

function linearToOklab(rgb: Rgb): { L: number; a: number; bb: number } {
	const r = channelToLinear(rgb.r),
		g = channelToLinear(rgb.g),
		b = channelToLinear(rgb.b);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return {
		L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		bb: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
	};
}

export function rgbToOklch(rgb: Rgb): Oklch {
	const { L, a, bb } = linearToOklab(rgb);
	const c = Math.sqrt(a * a + bb * bb);
	let h = (Math.atan2(bb, a) * 180) / Math.PI;
	if (h < 0) h += 360;
	return { l: L, c, h };
}

/* ------------------------------------------------------------------ */
/* Paletthåndtering                                                    */
/* ------------------------------------------------------------------ */

export function makeSwatch(role: RoleName, hsl: Hsl): Swatch {
	const rgb = hslToRgb(hsl);
	return {
		role,
		hex: rgbToHex(rgb),
		rgb,
		hsl: { h: Math.round(hsl.h) % 360, s: Math.round(hsl.s), l: Math.round(hsl.l) },
		oklch: rgbToOklch(rgb)
	};
}

export interface RoleAdjust {
	/** hue-offset i grader fra primary */
	hueOffset: number;
	s: number;
	l: number;
}

/**
 * Standardavledning fra inputfargen, etter metoden i reellen:
 * hue roteres i Fibonacci-grader, S/B settes til Fibonacci-prosenter.
 */
export const DEFAULT_ADJUSTMENTS: Record<RoleName, RoleAdjust> = {
	Primary: { hueOffset: 0, s: 81, l: 55 },
	Text: { hueOffset: 34, s: 21, l: 13 },
	Background: { hueOffset: 0, s: 13, l: 97 },
	Accent: { hueOffset: GOLDEN_ANGLE, s: 89, l: 55 },
	Muted: { hueOffset: 55, s: 34, l: 70 },
	Surface: { hueOffset: 0, s: 21, l: 91 }
};

/**
 * Juster Text sitt lysnivå (binærsøk) til kontrasten mot Background
 * oppfyller målet (WCAG AA: 4.5). Returnerer opprinnelig og ny kontrast.
 */
export function ensureTextContrast(
	text: Hsl,
	background: Hsl,
	target = 4.5
): { text: Hsl; ratio: number; originalRatio: number; fixed: boolean } {
	const bgRgb = hslToRgb(background);
	const originalRatio = contrastRatio(hslToRgb(text), bgRgb);
	if (originalRatio >= target) return { text, ratio: originalRatio, originalRatio, fixed: false };

	// Mørk text mot lys bakgrunn (standard): senk L. Snudd ved mørk bakgrunn.
	const bgIsLight = relativeLuminance(bgRgb) > 0.35;
	let lo = 0,
		hi = 100;
	if (bgIsLight) {
		hi = text.l;
	} else {
		lo = text.l;
	}
	let best: Hsl = text;
	for (let i = 0; i < 20; i++) {
		const mid = (lo + hi) / 2;
		const candidate = { ...text, l: mid };
		const ratio = contrastRatio(hslToRgb(candidate), bgRgb);
		if (ratio >= target) {
			best = candidate;
			if (bgIsLight) hi = mid;
			else lo = mid;
			if (hi - lo < 0.25) break;
		} else {
			if (bgIsLight) lo = mid;
			else hi = mid;
		}
	}
	return { text: best, ratio: contrastRatio(hslToRgb(best), bgRgb), originalRatio, fixed: true };
}

export interface GenerateOptions {
	/** palettmetode (default: fibonacci) */
	method?: PaletteMethodId;
	adjustments?: Partial<Record<RoleName, Partial<RoleAdjust>>>;
	/** mål-kontrast for Text↔Background (default 4.5, WCAG AA) */
	textContrastTarget?: number;
	/** deaktiver automatisk tekstjustering */
	autoFixText?: boolean;
}

export function generatePalette(inputHex: string, options: GenerateOptions = {}): Palette {
	const base = hexToHsl(inputHex);
	const metode = methodById(options.method ?? DEFAULT_METHOD);
	// Start med S/L-verdibanken, bruk metodens hue-offsets (og eventuelle S/L-avvik),
	// og la eksplisitte adjustments overstyre alt (brukes av sliderne).
	const adj: Record<RoleName, RoleAdjust> = {
		Primary: { ...DEFAULT_ADJUSTMENTS.Primary },
		Text: { ...DEFAULT_ADJUSTMENTS.Text },
		Background: { ...DEFAULT_ADJUSTMENTS.Background },
		Accent: { ...DEFAULT_ADJUSTMENTS.Accent },
		Muted: { ...DEFAULT_ADJUSTMENTS.Muted },
		Surface: { ...DEFAULT_ADJUSTMENTS.Surface }
	};
	for (const [role, patch] of Object.entries(metode.recipe)) {
		adj[role as RoleName] = { ...adj[role as RoleName], ...patch };
	}
	for (const [role, patch] of Object.entries(options.adjustments ?? {})) {
		adj[role as RoleName] = { ...adj[role as RoleName], ...patch };
	}
	const hslFor = (role: RoleName): Hsl => {
		const hue = base.h + adj[role].hueOffset;
		return {
			h: ((hue % 360) + 360) % 360,
			s: adj[role].s,
			l: adj[role].l
		};
	};

	const primary = makeSwatch('Primary', hslFor('Primary'));
	const background = makeSwatch('Background', hslFor('Background'));
	const accent = makeSwatch('Accent', hslFor('Accent'));
	const muted = makeSwatch('Muted', hslFor('Muted'));
	const surface = makeSwatch('Surface', hslFor('Surface'));

	let textHsl = hslFor('Text');
	const target = options.textContrastTarget ?? 4.5;
	let textContrast = contrastRatio(hslToRgb(textHsl), background.rgb);
	const original = textContrast;
	let fixed = false;
	if (options.autoFixText !== false && textContrast < target) {
		const res = ensureTextContrast(textHsl, hslFor('Background'), target);
		textHsl = res.text;
		textContrast = res.ratio;
		fixed = res.fixed;
	}
	const text = makeSwatch('Text', textHsl);

	return {
		input: rgbToHex(hexToRgb(inputHex)),
		primary,
		text,
		background,
		accent,
		muted,
		surface,
		textContrast,
		textContrastOriginal: original,
		textContrastFixed: fixed
	};
}

export function paletteToList(p: Palette): Swatch[] {
	return ROLE_ORDER.map((r) => p[r.toLowerCase() as keyof Palette] as Swatch);
}

/* ------------------------------------------------------------------ */
/* Notasjoner                                                          */
/* ------------------------------------------------------------------ */

export function fmtRgb(rgb: Rgb): string {
	return `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`;
}

export function fmtHsl(hsl: Hsl): string {
	return `hsl(${Math.round(((hsl.h % 360) + 360) % 360)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`;
}

export function fmtOklch(o: Oklch): string {
	return `oklch(${(o.l * 100).toFixed(1)}% ${(o.c).toFixed(3)} ${o.h.toFixed(1)})`;
}

/** Tilfeldig hex-farge i hele fargerommet. */
export function randomHex(): string {
	const h = Math.floor(Math.random() * 360);
	const s = 45 + Math.floor(Math.random() * 45);
	const l = 35 + Math.floor(Math.random() * 40);
	return hslToHex({ h, s, l });
}
