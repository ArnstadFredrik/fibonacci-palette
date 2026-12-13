import { describe, expect, it } from 'vitest';
import {
	PALETTE_METHODS,
	contrastRatio,
	generatePalette,
	hexToHsl,
	hexToRgb,
	hslToHex,
	hslToRgb,
	rgbToHex,
	rgbToHsl,
	rgbToOklch,
	randomHex,
	type PaletteMethodId,
	type RoleName
} from './palette';

/** Forventede hue-offsets per metode (grader fra basen). */
const FORVENTET_OFFSETS: Record<PaletteMethodId, Record<RoleName, number>> = {
	fibonacci: { Primary: 0, Text: 34, Background: 0, Accent: 144, Muted: 55, Surface: 0 },
	goldenAngle: {
		Primary: 0,
		Text: 137.5,
		Background: 275,
		Accent: 412.5,
		Muted: 550,
		Surface: 687.5
	},
	complementary: { Primary: 0, Text: 0, Background: 0, Accent: 180, Muted: 180, Surface: 0 },
	splitComplementary: { Primary: 0, Text: 34, Background: 0, Accent: 150, Muted: 210, Surface: 0 },
	analogous: { Primary: 0, Text: 34, Background: 0, Accent: 30, Muted: -30, Surface: 15 },
	triadic: { Primary: 0, Text: 34, Background: 0, Accent: 120, Muted: 240, Surface: 0 },
	tetradic: { Primary: 0, Text: 34, Background: 0, Accent: 90, Muted: 180, Surface: 270 },
	monochromatic: { Primary: 0, Text: 0, Background: 0, Accent: 0, Muted: 0, Surface: 0 }
};

const ROLES: RoleName[] = ['Primary', 'Text', 'Background', 'Accent', 'Muted', 'Surface'];

/** Inkl. ekstreme: svart, hvit, fullt mettede og nøytrale inputfarger. */
const INPUT_SETT = [
	'#e91e63',
	'#000000',
	'#ffffff',
	'#ff0000',
	'#00ff00',
	'#0000ff',
	'#808080',
	'#123456',
	'#f7e39a'
];

const normHue = (h: number) => ((h % 360) + 360) % 360;

describe('konverteringer', () => {
	it('hex -> rgb', () => {
		expect(hexToRgb('#e91e63')).toEqual({ r: 233, g: 30, b: 99 });
		expect(hexToRgb('#fff')).toEqual({ r: 255, g: 255, b: 255 });
	});

	it('rgb -> hex', () => {
		expect(rgbToHex({ r: 233, g: 30, b: 99 })).toBe('#e91e63');
		expect(rgbToHex({ r: 255, g: 255, b: 255 })).toBe('#ffffff');
	});

	it('hsl -> rgb -> hsl roundtrip', () => {
		for (const hsl of [
			{ h: 340, s: 81, l: 52 },
			{ h: 0, s: 0, l: 0 },
			{ h: 120, s: 100, l: 50 },
			{ h: 210, s: 13, l: 97 },
			{ h: 55, s: 89, l: 55 },
			{ h: 300, s: 70, l: 81 }
		]) {
			const back = rgbToHsl(hslToRgb(hsl));
			expect(Math.round(back.h)).toBe(hsl.h);
			// 8-bits kvantisering kan gi ±1 i S/L
			expect(Math.abs(Math.round(back.s) - hsl.s)).toBeLessThanOrEqual(1);
			expect(Math.abs(Math.round(back.l) - hsl.l)).toBeLessThanOrEqual(1);
		}
	});

	it('hex -> hsl -> hex roundtrip', () => {
		for (const hex of ['#e91e63', '#336699', '#abcdef', '#000000', '#ffffff', '#123456']) {
			expect(hslToHex(hexToHsl(hex))).toBe(hex.toLowerCase());
		}
	});

	it('oklch gir fornuftige verdier for rødt', () => {
		const o = rgbToOklch({ r: 255, g: 0, b: 0 });
		expect(o.l).toBeGreaterThan(0.5);
		expect(o.l).toBeLessThan(0.7);
		expect(o.c).toBeGreaterThan(0.2);
		expect(Math.round(o.h)).toBe(29);
	});
});

describe('WCAG-kontrast', () => {
	it('hvit mot svart = 21', () => {
		expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1);
	});

	it('samme farge = 1', () => {
		expect(contrastRatio('#808080', '#808080')).toBeCloseTo(1, 5);
	});

	it('kjent verdi: hvit mot #767676 ca 4.54', () => {
		expect(contrastRatio('#ffffff', '#767676')).toBeGreaterThan(4.5);
	});
});

describe('palettgenerering', () => {
	it('accent-hue er primary + 144 grader (golden angle)', () => {
		const p = generatePalette('#e91e63');
		const expected = (rgbToHsl(hexToRgb('#e91e63')).h + 144) % 360;
		expect(p.accent.hsl.h).toBe(Math.round(expected));
	});

	it('tekst mot bakgrunn oppfyller WCAG AA etter autofiks', () => {
		for (const hex of ['#e91e63', '#221100', '#7fffd4', '#808080']) {
			const p = generatePalette(hex);
			expect(p.textContrast).toBeGreaterThanOrEqual(4.5);
			expect(contrastRatio(p.text.rgb, p.background.rgb)).toBeCloseTo(p.textContrast, 4);
		}
	});

	it('rapporterer opprinnelig kontrast ved fikse', () => {
		const p = generatePalette('#111111'); // veldig mørk: tekst trenger justering
		if (p.textContrastFixed) {
			expect(p.textContrastOriginal).toBeLessThan(4.5);
			expect(p.textContrast).toBeGreaterThanOrEqual(4.5);
		}
	});

	it('alle farger er gyldige hex-strenger', () => {
		const p = generatePalette('#336699');
		for (const s of [p.primary, p.text, p.background, p.accent, p.muted, p.surface]) {
			expect(s.hex).toMatch(/^#[0-9a-f]{6}$/);
		}
	});

	it('håndterer FIB-prosent-snap for S/B', () => {
		const p = generatePalette('#e91e63', {
			adjustments: { Accent: { s: 89, l: 55 } }
		});
		expect(p.accent.hsl.s).toBe(89);
		expect(p.accent.hsl.l).toBe(55);
	});

	it('randomHex gir gyldig hex', () => {
		for (let i = 0; i < 20; i++) {
			expect(randomHex()).toMatch(/^#[0-9a-f]{6}$/);
		}
	});
});

describe('palettmetoder', () => {
	it('alle 8 metoder er definert med norsk navn og beskrivelse', () => {
		expect(PALETTE_METHODS).toHaveLength(8);
		for (const m of PALETTE_METHODS) {
			expect(m.label.length).toBeGreaterThan(0);
			expect(m.beskrivelse.length).toBeGreaterThan(0);
		}
	});

	for (const metode of PALETTE_METHODS) {
		describe(metode.id, () => {
			it('hue-offsets følger metodens oppskrift', () => {
				const base = hexToHsl('#e91e63');
				const p = generatePalette('#e91e63', { method: metode.id });
				for (const rolle of ROLES) {
					const swatch = p[rolle.toLowerCase() as 'primary' | 'text' | 'background' | 'accent' | 'muted' | 'surface'];
					const forventet = normHue(base.h + FORVENTET_OFFSETS[metode.id][rolle]);
					// Tekst kan få justert L av autofiksen, men hue skal være urørt
					expect(swatch.hsl.h).toBe(Math.round(forventet));
				}
			});

			it('tekst/bakgrunn-kontrast >= 4.5 for alle inputfarger', () => {
				for (const hex of INPUT_SETT) {
					const p = generatePalette(hex, { method: metode.id });
					const ratio = contrastRatio(p.text.rgb, p.background.rgb);
					expect(ratio).toBeGreaterThanOrEqual(4.5);
					expect(p.textContrast).toBeCloseTo(ratio, 4);
				}
			});
		});
	}

	it('analog med base nær 0° gir gyldig (ikke-negativ) hue for Muted', () => {
		const p = generatePalette('#0a0a0a', { method: 'analogous' });
		expect(p.muted.hsl.h).toBeGreaterThanOrEqual(0);
		expect(p.muted.hsl.h).toBeLessThan(360);
	});

	it('monokrom gir samme hue for alle roller (med mettet input)', () => {
		const p = generatePalette('#e91e63', { method: 'monochromatic' });
		const hues = ROLES.map(
			(r) => p[r.toLowerCase() as 'primary' | 'text' | 'background' | 'accent' | 'muted' | 'surface'].hsl.h
		);
		for (const h of hues) expect(h).toBe(p.primary.hsl.h);
	});
});
