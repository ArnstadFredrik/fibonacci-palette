// Eksportformater: CSS custom properties, Tailwind v4/v3, JSON, rå lister, .gpl
import {
	ROLE_ORDER,
	fmtHsl,
	fmtOklch,
	fmtRgb,
	type Palette,
	type RoleName,
	type Swatch
} from './palette';

export interface ExportSwatch extends Swatch {
	nameLower: string;
	nameNorwegian: string;
}

const NO_NAMES: Record<RoleName, string> = {
	Primary: 'Primærfarge',
	Text: 'Tekstfarge',
	Background: 'Bakgrunnsfarge',
	Accent: 'Aksentfarge',
	Muted: 'Dempet farge',
	Surface: 'Overflatefarge'
};

export function exportSwatches(p: Palette): ExportSwatch[] {
	return ROLE_ORDER.map((role) => {
		const s = p[role.toLowerCase() as keyof Palette] as Swatch;
		return { ...s, nameLower: role.toLowerCase(), nameNorwegian: NO_NAMES[role] };
	});
}

/** CSS custom properties (:root-blokk) */
export function toCssVars(p: Palette): string {
	const lines = exportSwatches(p).map(
		(s) => `\t--color-${s.nameLower}: ${s.hex};`
	);
	return `:root {\n${lines.join('\n')}\n}`;
}

/** Tailwind v4 @theme-blokk */
export function toTailwindV4(p: Palette): string {
	const lines = exportSwatches(p).map((s) => `\t--color-${s.nameLower}: ${s.hex};`);
	return `@theme {\n${lines.join('\n')}\n}`;
}

/** Tailwind v3 tailwind.config.js-snutt */
export function toTailwindV3(p: Palette): string {
	const lines = exportSwatches(p).map((s) => `\t\t\t'${s.nameLower}': '${s.hex}'`);
	return `// tailwind.config.js\nmodule.exports = {\n\ttheme: {\n\t\textend: {\n\t\t\tcolors: {\n${lines.join(',\n')}\n\t\t\t}\n\t\t}\n\t}\n};`;
}

/** JSON med alle roller x alle notasjoner */
export function toJson(p: Palette): string {
	const data = {
		input: p.input,
		textContrast: Number(p.textContrast.toFixed(2)),
		roles: exportSwatches(p).map((s) => ({
			role: s.role,
			navn: s.nameNorwegian,
			hex: s.hex,
			rgb: fmtRgb(s.rgb),
			hsl: fmtHsl(s.hsl),
			oklch: fmtOklch(s.oklch)
		}))
	};
	return JSON.stringify(data, null, 2);
}

/** Rå lister, én farge per linje */
export function toRawList(p: Palette, format: 'hex' | 'rgb' | 'hsl' | 'oklch'): string {
	return exportSwatches(p)
		.map((s) => {
			switch (format) {
				case 'hex':
					return s.hex;
				case 'rgb':
					return fmtRgb(s.rgb);
				case 'hsl':
					return fmtHsl(s.hsl);
				case 'oklch':
					return fmtOklch(s.oklch);
			}
		})
		.join('\n');
}

/** GIMP-palette (.gpl), tekstformat */
export function toGpl(p: Palette, paletteName: string): string {
	const header = `GIMP Palette\nName: ${paletteName}\nColumns: 6\n#\n`;
	const rows = exportSwatches(p)
		.map(
			(s) =>
				`${String(Math.round(s.rgb.r)).padStart(3)} ${String(Math.round(s.rgb.g)).padStart(3)} ${String(
					Math.round(s.rgb.b)
				).padStart(3)}\t${s.nameNorwegian}`
		)
		.join('\n');
	return header + rows + '\n';
}

/** Filnavn-fragment fra inputfargen, f.eks. «e91e63» */
export function fileStem(hex: string): string {
	return hex.trim().replace(/^#/, '').toLowerCase();
}

/** Alle råformater som kopierbare strenger */
export function rawFormats(p: Palette): { label: string; key: 'hex' | 'rgb' | 'hsl' | 'oklch'; text: string }[] {
	return [
		{ label: 'HEX', key: 'hex', text: toRawList(p, 'hex') },
		{ label: 'RGB', key: 'rgb', text: toRawList(p, 'rgb') },
		{ label: 'HSL', key: 'hsl', text: toRawList(p, 'hsl') },
		{ label: 'OKLCH', key: 'oklch', text: toRawList(p, 'oklch') }
	];
}
