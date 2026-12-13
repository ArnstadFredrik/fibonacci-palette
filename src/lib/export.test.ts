import { describe, expect, it } from 'vitest';
import {
	exportSwatches,
	rawFormats,
	toCssVars,
	toGpl,
	toJson,
	toRawList,
	toTailwindV3,
	toTailwindV4
} from './export';
import { generatePalette } from './palette';

const PALETTE = generatePalette('#e91e63');

describe('eksportformater', () => {
	it('CSS custom properties inneholder alle roller', () => {
		const css = toCssVars(PALETTE);
		expect(css).toMatch(/^:root \{/);
		for (const role of ['primary', 'text', 'background', 'accent', 'muted', 'surface']) {
			expect(css).toContain(`--color-${role}: #`);
		}
		expect(css.split('\n')).toHaveLength(8); // åpne + 6 farger + lukke
	});

	it('Tailwind v4 @theme-blokk', () => {
		const tw = toTailwindV4(PALETTE);
		expect(tw).toMatch(/^@theme \{/);
		expect(tw).toContain('--color-accent: #');
	});

	it('Tailwind v3 config-snutt', () => {
		const tw3 = toTailwindV3(PALETTE);
		expect(tw3).toContain("'primary': '#");
		expect(tw3).toContain('module.exports');
	});

	it('JSON inneholder alle notasjoner for alle roller', () => {
		const json = JSON.parse(toJson(PALETTE));
		expect(json.roles).toHaveLength(6);
		for (const r of json.roles) {
			expect(r.hex).toMatch(/^#[0-9a-f]{6}$/);
			expect(r.rgb).toMatch(/^rgb\(/);
			expect(r.hsl).toMatch(/^hsl\(/);
			expect(r.oklch).toMatch(/^oklch\(/);
		}
	});

	it('rå lister har seks linjer hver', () => {
		for (const f of rawFormats(PALETTE)) {
			expect(f.text.split('\n')).toHaveLength(6);
		}
	});

	it('hex-liste starter med primary-hexen', () => {
		expect(toRawList(PALETTE, 'hex').split('\n')[0]).toBe(PALETTE.primary.hex);
	});

	it('GPL har gyldig header og 6 rader', () => {
		const gpl = toGpl(PALETTE, 'Test-palett');
		expect(gpl).toMatch(/^GIMP Palette\nName: Test-palett\nColumns: 6\n#\n/);
		expect(gpl.trim().split('\n').slice(4)).toHaveLength(6);
	});

	it('eksportliste har 6 swatcher med norske navn', () => {
		const sw = exportSwatches(PALETTE);
		expect(sw).toHaveLength(6);
		expect(sw[0].nameNorwegian).toBe('Primærfarge');
		expect(sw[3].role).toBe('Accent');
	});
});
