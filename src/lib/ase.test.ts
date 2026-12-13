import { describe, expect, it } from 'vitest';
import { generateAse, parseAse } from './ase';
import { generatePalette } from './palette';

describe('ASE roundtrip', () => {
	it('genererer og parser tilbake samme farger og navn', () => {
		const p = generatePalette('#e91e63');
		const colors = [
			{ name: 'Primary', r: p.primary.rgb.r, g: p.primary.rgb.g, b: p.primary.rgb.b },
			{ name: 'Text', r: p.text.rgb.r, g: p.text.rgb.g, b: p.text.rgb.b },
			{ name: 'Background', r: p.background.rgb.r, g: p.background.rgb.g, b: p.background.rgb.b },
			{ name: 'Accent', r: p.accent.rgb.r, g: p.accent.rgb.g, b: p.accent.rgb.b },
			{ name: 'Muted', r: p.muted.rgb.r, g: p.muted.rgb.g, b: p.muted.rgb.b },
			{ name: 'Surface', r: p.surface.rgb.r, g: p.surface.rgb.g, b: p.surface.rgb.b }
		];

		const ase = generateAse('Fibonacci-palett', colors);
		// signatur
		expect(String.fromCharCode(...ase.slice(0, 4))).toBe('ASEF');
		// blokkantall = 2 (gruppe) + 6 (farger)
		const blockCount = (ase[8] << 24) | (ase[9] << 16) | (ase[10] << 8) | ase[11];
		expect(blockCount).toBe(8);

		const parsed = parseAse(ase);
		expect(parsed.groups).toHaveLength(1);
		expect(parsed.groups[0].name).toBe('Fibonacci-palett');
		expect(parsed.groups[0].colors).toHaveLength(6);
		parsed.groups[0].colors.forEach((c, i) => {
			expect(c.name).toBe(colors[i].name);
			expect(c.model).toBe('RGB ');
			expect(c.r).toBe(colors[i].r);
			expect(c.g).toBe(colors[i].g);
			expect(c.b).toBe(colors[i].b);
		});
	});

	it('float32-bevaring: 0.5 i hver kanal = 128 runde-trip', () => {
		const ase = generateAse('test', [{ name: 'grå', r: 128, g: 128, b: 128 }]);
		const parsed = parseAse(ase);
		expect(parsed.groups[0].colors[0].r).toBe(128);
	});

	it('håndterer unicode-navn', () => {
		const ase = generateAse('Palett-æøå', [{ name: 'Primærfarge', r: 1, g: 2, b: 3 }]);
		const parsed = parseAse(ase);
		expect(parsed.groups[0].name).toBe('Palett-æøå');
		expect(parsed.groups[0].colors[0].name).toBe('Primærfarge');
	});
});
