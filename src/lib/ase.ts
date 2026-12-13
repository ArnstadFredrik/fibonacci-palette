// Adobe Swatch Exchange (.ase) generator.
// Format: "ASEF"-signatur, versjon 1.0, blokker (group start/end, color entries)
// med RGB som 3x float32 big-endian. Navn er UTF-16BE, null-terminert.

interface AseColor {
	name: string;
	/** 0-255 */
	r: number;
	g: number;
	b: number;
}

const COLOR_ENTRY = 0x0001;
const GROUP_START = 0xc001;
const GROUP_END = 0xc002;

function writeUint16(buf: number[], v: number): void {
	buf.push((v >> 8) & 0xff, v & 0xff);
}

function writeUint32(buf: number[], v: number): void {
	buf.push((v >>> 24) & 0xff, (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff);
}

function writeFloat32(buf: number[], v: number): void {
	const view = new DataView(new ArrayBuffer(4));
	view.setFloat32(0, v, false); // big-endian
	for (let i = 0; i < 4; i++) buf.push(view.getUint8(i));
}

function writeName(buf: number[], name: string): void {
	// Lengde inkluderer null-terminatoren, som uint16 i antall UTF-16-tegn.
	writeUint16(buf, name.length + 1);
	for (const ch of name) writeUint16(buf, ch.codePointAt(0) ?? 0);
	writeUint16(buf, 0);
}

function colorEntryBlock(color: AseColor): number[] {
	const body: number[] = [];
	writeName(body, color.name);
	for (const ch of 'RGB ') body.push(ch.charCodeAt(0));
	// sRGB-komponenter som float32 i 0-1
	writeFloat32(body, color.r / 255);
	writeFloat32(body, color.g / 255);
	writeFloat32(body, color.b / 255);
	writeUint16(body, 0); // fargetype: 0 = global
	return finishBlock(COLOR_ENTRY, body);
}

function groupStartBlock(name: string): number[] {
	const body: number[] = [];
	writeName(body, name);
	return finishBlock(GROUP_START, body);
}

function groupEndBlock(): number[] {
	return finishBlock(GROUP_END, []);
}

function finishBlock(type: number, body: number[]): number[] {
	const block: number[] = [];
	writeUint16(block, type);
	writeUint32(block, body.length);
	return block.concat(body);
}

/** Generer en komplett .ase-fil som Uint8Array. */
export function generateAse(groupName: string, colors: AseColor[]): Uint8Array {
	const out: number[] = [];
	for (const ch of 'ASEF') out.push(ch.charCodeAt(0));
	writeUint16(out, 1); // versjon 1.0
	writeUint16(out, 0);
	writeUint32(out, colors.length + 2); // blokker: gruppe-start/slutt + farger
	out.push(...groupStartBlock(groupName));
	for (const c of colors) out.push(...colorEntryBlock(c));
	out.push(...groupEndBlock());
	return new Uint8Array(out);
}

export interface ParsedAseColor {
	name: string;
	model: string;
	r: number;
	g: number;
	b: number;
}
export interface ParsedAse {
	groups: { name: string; colors: ParsedAseColor[] }[];
}

/** Enkel parser (brukes i tester og til verifikasjon). */
export function parseAse(data: Uint8Array): ParsedAse {
	const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
	let pos = 0;
	const sig = String.fromCharCode(
		view.getUint8(pos),
		view.getUint8(pos + 1),
		view.getUint8(pos + 2),
		view.getUint8(pos + 3)
	);
	if (sig !== 'ASEF') throw new Error('Ugyldig ASE-signatur');
	pos += 4;
	pos += 4; // versjon
	const blockCount = view.getUint32(pos, false);
	pos += 4;

	const readName = (): string => {
		const len = view.getUint16(pos, false);
		pos += 2;
		let name = '';
		for (let i = 0; i < len - 1; i++) {
			name += String.fromCharCode(view.getUint16(pos, false));
			pos += 2;
		}
		pos += 2; // null-terminator
		return name;
	};

	const result: ParsedAse = { groups: [] };
	let current: { name: string; colors: ParsedAseColor[] } | null = null;

	for (let i = 0; i < blockCount; i++) {
		const type = view.getUint16(pos, false);
		pos += 2;
		const length = view.getUint32(pos, false);
		pos += 4;
		const blockEnd = pos + length;

		if (type === GROUP_START) {
			current = { name: readName(), colors: [] };
			result.groups.push(current);
		} else if (type === GROUP_END) {
			current = null;
		} else if (type === COLOR_ENTRY) {
			const name = readName();
			const model = String.fromCharCode(
				view.getUint8(pos),
				view.getUint8(pos + 1),
				view.getUint8(pos + 2),
				view.getUint8(pos + 3)
			);
			pos += 4;
			const r = Math.round(view.getFloat32(pos, false) * 255);
			const g = Math.round(view.getFloat32(pos + 4, false) * 255);
			const b = Math.round(view.getFloat32(pos + 8, false) * 255);
			pos += 12;
			const color = { name, model, r, g, b };
			if (current) current.colors.push(color);
			else result.groups.push({ name: name, colors: [color] });
		}
		pos = blockEnd;
	}
	return result;
}
