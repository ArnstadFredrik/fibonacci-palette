<script lang="ts">
	import { generateAse } from '$lib/ase';
	import {
		toCssVars,
		toGpl,
		toJson,
		toRawList,
		toTailwindV3,
		toTailwindV4,
		rawFormats,
		fileStem
	} from '$lib/export';
	import {
		FIB_PERCENTS,
		ROLE_ORDER,
		fmtHsl,
		fmtOklch,
		fmtRgb,
		generatePalette,
		hexToHsl,
		randomHex,
		type RoleName
	} from '$lib/palette';

	const PRESET_INPUT = '#e91e63';

	let inputHex = $state(PRESET_INPUT);
	let hexfelt = $state(PRESET_INPUT);
	let feil = $state('');
	let kopiert = $state('');
	let brukJusterteVerdier = $state(true);

	const NORSK_NAVN: Record<RoleName, string> = {
		Primary: 'Primærfarge',
		Text: 'Tekstfarge',
		Background: 'Bakgrunnsfarge',
		Accent: 'Aksentfarge',
		Muted: 'Dempet farge',
		Surface: 'Overflatefarge'
	};

	// S/L per rolle (lysstyrke = HSL-lightness). Hue er fast: golden angle-rotasjoner.
	const startPalett = generatePalette(PRESET_INPUT);
	let verdier = $state<Record<RoleName, { s: number; l: number }>>({
		Primary: { s: 81, l: 55 },
		Text: { s: 21, l: 13 },
		Background: { s: 13, l: 97 },
		Accent: { s: 89, l: 55 },
		Muted: { s: 34, l: 70 },
		Surface: { s: 21, l: 91 }
	});

	const palett = $derived.by(() => {
		if (!brukJusterteVerdier) return generatePalette(inputHex);
		try {
			return generatePalette(inputHex, { adjustments: verdier });
		} catch {
			return generatePalette(PRESET_INPUT);
		}
	});

	const swatcher = $derived(
		ROLE_ORDER.map((rolle) => {
			const s = palett[rolle.toLowerCase() as 'primary' | 'text' | 'background' | 'accent' | 'muted' | 'surface'];
			const verdien = brukJusterteVerdier ? verdier[rolle] : { s: s.hsl.s, l: s.hsl.l };
			return { rolle, ...s, verdi: verdien, nameNorwegian: NORSK_NAVN[rolle] };
		})
	);

	const stem = $derived(fileStem(palett.input));

	function gyldigHex(hex: string): boolean {
		return /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim());
	}

	function normaliser(hex: string): string {
		let h = hex.trim().replace(/^#/, '');
		if (h.length === 3) h = h.split('').map((c) => c + c).join('');
		return `#${h.toLowerCase()}`;
	}

	function brukHex(hex: string) {
		if (!gyldigHex(hex)) {
			feil = 'Ugyldig hex-farge (bruk f.eks. #e91e63)';
			return;
		}
		feil = '';
		inputHex = normaliser(hex);
		hexfelt = inputHex;
		// Behold Fib-prosent-verdiene, men synk til gjeldende verdi
		const p = generatePalette(inputHex);
		if (!brukJusterteVerdier) {
			verdier = {
				Primary: { s: p.primary.hsl.s, l: p.primary.hsl.l },
				Text: { s: p.text.hsl.s, l: p.text.hsl.l },
				Background: { s: p.background.hsl.s, l: p.background.hsl.l },
				Accent: { s: p.accent.hsl.s, l: p.accent.hsl.l },
				Muted: { s: p.muted.hsl.s, l: p.muted.hsl.l },
				Surface: { s: p.surface.hsl.s, l: p.surface.hsl.l }
			};
		}
	}

	function fraVelger(e: Event) {
		brukHex((e.target as HTMLInputElement).value);
	}

	function tilfeldig() {
		brukHex(randomHex());
		brukJusterteVerdier = false;
	}

	function reellPreset() {
		brukJusterteVerdier = true;
		verdier = {
			Primary: { s: 81, l: 55 },
			Text: { s: 21, l: 13 },
			Background: { s: 13, l: 97 },
			Accent: { s: 89, l: 55 },
			Muted: { s: 34, l: 70 },
			Surface: { s: 21, l: 91 }
		};
		brukHex(PRESET_INPUT);
	}

	function hexFraFarge(e: Event) {
		const hex = (e.target as HTMLInputElement).value;
		inputHex = normaliser(hex);
		hexfelt = inputHex;
		feil = '';
	}

	async function kopier(tekst: string, label: string) {
		try {
			await navigator.clipboard.writeText(tekst);
		} catch {
			// fallback for kontekster uten clipboard-API
			const ta = document.createElement('textarea');
			ta.value = tekst;
			document.body.appendChild(ta);
			ta.select();
			document.execCommand('copy');
			ta.remove();
		}
		kopiert = label;
		setTimeout(() => {
			if (kopiert === label) kopiert = '';
		}, 1500);
	}

	function lastNed(innhold: Uint8Array | string, filnavn: string, mime: string) {
		const blob = new Blob([innhold as BlobPart], { type: mime });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = filnavn;
		a.click();
		URL.revokeObjectURL(url);
	}

	function lastNedAse() {
		lastNed(
			generateAse(
				'Fibonacci-palett',
				swatcher.map((s) => ({
					name: s.rolle,
					r: s.rgb.r,
					g: s.rgb.g,
					b: s.rgb.b
				}))
			),
			`palette-${stem}.ase`,
			'application/octet-stream'
		);
	}

	function lastNedGpl() {
		lastNed(toGpl(palett, `Fibonacci-palett ${palett.input}`), `palette-${stem}.gpl`, 'text/plain');
	}

	function kontrastBadge(ratio: number): { label: string; ok: boolean; nivaa: string } {
		if (ratio >= 7) return { label: 'AAA', ok: true, nivaa: 'AAA' };
		if (ratio >= 4.5) return { label: 'AA', ok: true, nivaa: 'AA' };
		if (ratio >= 3) return { label: 'AA (stor tekst)', ok: false, nivaa: 'AA-lg' };
		return { label: 'Sviktende', ok: false, nivaa: 'fail' };
	}

	const raaFormater = $derived(rawFormats(palett));
</script>

<svelte:head>
	<title>Fibonacci-palett — fargepalett fra én farge</title>
	<meta
		name="description"
		content="Generer harmoniske fargepaletter fra én inputfarge med Fibonacci/golden angle-metoden."
	/>
</svelte:head>

<main>
	<header>
		<h1>Fibonacci-palett</h1>
		<p class="ingress">
			Én inputfarge → komplett rollepalett. Hue roteres i Fibonacci-grader (golden angle, +144°), og
			metning/lysstyrke hentes fra Fibonacci-prosentene.
		</p>
	</header>

	<!-- Inndata -->
	<section class="kort" aria-label="Inndatafarge">
		<h2>Inputfarge</h2>
		<div class="rad">
			<label class="velger">
				<input type="color" value={palett.input} oninput={fraVelger} aria-label="Fargevelger" />
				<span>Fargevelger</span>
			</label>
			<label class="hexfelt">
				<span>Hex</span>
				<input
					type="text"
					bind:value={hexfelt}
					onchange={() => brukHex(hexfelt)}
					placeholder="#e91e63"
					aria-label="Hex-verdi"
				/>
			</label>
			<div class="knapper">
				<button type="button" onclick={tilfeldig}>🎲 Tilfeldig farge</button>
				<button type="button" onclick={reellPreset}>↺ Gjenopprett fra reellen</button>
			</div>
		</div>
		{#if feil}
			<p class="feil" role="alert">{feil}</p>
		{/if}
	</section>

	<!-- Kontraststatus -->
	<section class="kort kontrast" aria-label="Kontrast mellom tekst og bakgrunn">
		<h2>Kontrast Tekst ↔ Bakgrunn</h2>
		<p class="storverdi">{palett.textContrast.toFixed(2)} : 1</p>
		<p>
			<span class="badge {kontrastBadge(palett.textContrast).ok ? 'ok' : 'svikt'}">
				WCAG {kontrastBadge(palett.textContrast).label}
			</span>
			{#if palett.textContrastFixed}
				<span class="fikset">
					Automatisk justert fra {palett.textContrastOriginal.toFixed(2)} : 1 for å oppfylle AA
					(4,5 : 1).
				</span>
			{/if}
		</p>
	</section>

	<!-- Palett -->
	<section aria-label="Palett">
		<h2>Paletten</h2>
		<div class="palettgrid">
			{#each swatcher as s (s.rolle)}
				<article class="swatch" style="--sw: {s.hex}">
					<div class="fargeflate">
						<span class="rolle">{s.rolle}</span>
						<span class="norsk">{s.nameNorwegian}</span>
					</div>
					<div class="verdier">
						<button class="verdi" type="button" onclick={() => kopier(s.hex, s.rolle + ' hex')} title="Kopier hex">
							{s.hex}
						</button>
						<button class="verdi" type="button" onclick={() => kopier(fmtRgb(s.rgb), s.rolle + ' rgb')} title="Kopier rgb">
							{fmtRgb(s.rgb)}
						</button>
						<button class="verdi" type="button" onclick={() => kopier(fmtHsl(s.hsl), s.rolle + ' hsl')} title="Kopier hsl">
							{fmtHsl(s.hsl)}
						</button>
						<button class="verdi" type="button" onclick={() => kopier(fmtOklch(s.oklch), s.rolle + ' oklch')} title="Kopier oklch">
							{fmtOklch(s.oklch)}
						</button>
					</div>
					<div class="slidere">
						<label>
							<span>M. {Math.round(s.verdi.s)}%</span>
							<input
								type="range"
								min="0"
								max="100"
								value={s.verdi.s}
								oninput={(e) => {
									brukJusterteVerdier = true;
									verdier = { ...verdier, [s.rolle]: { ...s.verdi, s: +(e.target as HTMLInputElement).value } };
								}}
								aria-label="Metning for {s.rolle}"
							/>
						</label>
						<label>
							<span>L. {Math.round(s.verdi.l)}%</span>
							<input
								type="range"
								min="0"
								max="100"
								value={s.verdi.l}
								oninput={(e) => {
									brukJusterteVerdier = true;
									verdier = { ...verdier, [s.rolle]: { ...s.verdi, l: +(e.target as HTMLInputElement).value } };
								}}
								aria-label="Lysstyrke for {s.rolle}"
							/>
						</label>
						<div class="fibknapper" role="group" aria-label="Fibonacci-prosenter for {s.rolle}">
							{#each FIB_PERCENTS as fib (fib)}
								<button
									type="button"
									class="fib {Math.round(s.verdi.s) === fib || Math.round(s.verdi.l) === fib ? 'aktiv' : ''}"
									onclick={() => {
										brukJusterteVerdier = true;
										verdier = { ...verdier, [s.rolle]: { s: fib, l: fib } };
									}}
								>
									{fib}
								</button>
							{/each}
						</div>
					</div>
					{#if kopiert === s.rolle + ' hex'}
						<span class="toast">Kopiert!</span>
					{/if}
				</article>
			{/each}
		</div>
	</section>

	<!-- Forhåndsvisning -->
	<section class="kort" aria-label="Forhåndsvisning">
		<h2>Forhåndsvisning</h2>
		<div
			class="mock"
			style="background: {palett.background.hex}; color: {palett.text.hex}; border-color: {palett.surface.hex}"
		>
			<div class="mock-badge" style="background: {palett.muted.hex}; color: {palett.background.hex}">
				Forhåndsvisning
			</div>
			<h3 style="color: {palett.primary.hex}">Fibonacci lager harmoniske paletter</h3>
			<p style="color: {palett.text.hex}">
				Golden angle (144°) sprer hue-fargene jevnt rundt fargesirkelen, mens Fibonacci-prosentene
				gir rolig metning og lysstyrke. Teksten her bruker tekstfargen fra paletten.
			</p>
			<div class="mock-rad">
				<button class="mock-knapp" style="background: {palett.accent.hex}; color: {palett.background.hex}">
					Aksentknapp
				</button>
				<button
					class="mock-knapp sekundaer"
					style="background: {palett.surface.hex}; color: {palett.primary.hex}; border: 1px solid {palett.muted.hex}"
				>
					Sekundærknapp
				</button>
			</div>
		</div>
	</section>

	<!-- Eksport -->
	<section class="kort" aria-label="Eksport">
		<h2>Eksport</h2>
		<div class="eksportgrid">
			<div class="eksporthlokk">
				<div class="hlokkhode">
					<h3>CSS custom properties</h3>
					<button type="button" onclick={() => kopier(toCssVars(palett), 'css')}>Kopier</button>
				</div>
				<pre>{toCssVars(palett)}</pre>
			</div>
			<div class="eksporthlokk">
				<div class="hlokkhode">
					<h3>Tailwind v4 (@theme)</h3>
					<button type="button" onclick={() => kopier(toTailwindV4(palett), 'tw4')}>Kopier</button>
				</div>
				<pre>{toTailwindV4(palett)}</pre>
			</div>
			<div class="eksporthlokk">
				<div class="hlokkhode">
					<h3>Tailwind v3 (config)</h3>
					<button type="button" onclick={() => kopier(toTailwindV3(palett), 'tw3')}>Kopier</button>
				</div>
				<pre>{toTailwindV3(palett)}</pre>
			</div>
			<div class="eksporthlokk">
				<div class="hlokkhode">
					<h3>JSON</h3>
					<button type="button" onclick={() => kopier(toJson(palett), 'json')}>Kopier</button>
				</div>
				<pre>{toJson(palett)}</pre>
			</div>
			{#each raaFormater as f (f.key)}
				<div class="eksporthlokk">
					<div class="hlokkhode">
						<h3>{f.label}</h3>
						<button type="button" onclick={() => kopier(f.text, f.key)}>Kopier</button>
					</div>
					<pre>{f.text}</pre>
				</div>
			{/each}
		</div>

		<div class="nedlasting">
			<button type="button" class="hovedknapp" onclick={lastNedAse}>⬇ Last ned .ase</button>
			<button type="button" class="hovedknapp" onclick={lastNedGpl}>⬇ Last ned .gpl</button>
			<span class="filnavn">palette-{stem}.ase / palette-{stem}.gpl</span>
		</div>
	</section>

	<footer>
		<p>
			Metode: Fibonacci-tallene 1 1 2 3 5 8 13 21 34 55 89 144 som verdibank; hue roteres 144°
			(golden angle-tilnærming) mellom roller. Basert på Instagram-reellen «Fibonacci sequence to
			make your color palette».
		</p>
	</footer>
</main>

{#if kopiert}
	<div class="globaltoast" role="status">✓ Kopiert til utklippstavlen</div>
{/if}

<style>
	main {
		max-width: 1080px;
		margin: 0 auto;
		padding: 2.5rem 1.25rem 4rem;
		display: grid;
		gap: 1.75rem;
	}
	header h1 {
		margin: 0 0 0.35rem;
		font-size: 2rem;
	}
	.ingress {
		color: var(--muted);
		max-width: 46rem;
		margin: 0;
	}
	.kort {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 1.5rem;
	}
	.kort h2 {
		margin: 0 0 1rem;
		font-size: 1.05rem;
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		font-weight: 600;
		font-size: 0.8rem;
	}
	.rad {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: end;
	}
	.velger,
	.hexfelt {
		display: grid;
		gap: 0.3rem;
		font-size: 0.8rem;
		color: var(--muted);
	}
	.velger input {
		width: 64px;
		height: 48px;
		border: 1px solid var(--line);
		border-radius: 10px;
		background: none;
		padding: 2px;
		cursor: pointer;
	}
	.hexfelt input {
		width: 10rem;
		padding: 0.55rem 0.75rem;
		border: 1px solid var(--line);
		border-radius: 10px;
		background: var(--bg);
	}
	.knapper {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.knapper button {
		border: 1px solid var(--line);
		background: var(--bg);
		border-radius: 10px;
		padding: 0.55rem 0.9rem;
		transition: border-color 0.15s;
	}
	.knapper button:hover {
		border-color: var(--accent);
	}
	.feil {
		color: #b3261e;
		margin: 0.75rem 0 0;
		font-size: 0.9rem;
	}
	.kontrast .storverdi {
		font-size: 2rem;
		font-weight: 600;
		margin: 0 0 0.4rem;
		font-variant-numeric: tabular-nums;
	}
	.badge {
		display: inline-block;
		padding: 0.15rem 0.6rem;
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 600;
	}
	.badge.ok {
		background: #e5f3ea;
		color: #1e6b3a;
	}
	.badge.svikt {
		background: #fbe9e7;
		color: #b3261e;
	}
	.fikset {
		color: var(--muted);
		font-size: 0.9rem;
		margin-left: 0.5rem;
	}
	.palettgrid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
		gap: 1rem;
	}
	.swatch {
		position: relative;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
		background: var(--surface);
		display: flex;
		flex-direction: column;
	}
	.fargeflate {
		background: var(--sw);
		padding: 1.4rem 1.1rem;
		min-height: 5.5rem;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: 0.1rem;
	}
	.rolle {
		font-weight: 600;
		font-size: 1.05rem;
	}
	.norsk {
		font-size: 0.8rem;
		opacity: 0.75;
	}
	.verdier {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		padding: 0.75rem 0.9rem 0;
	}
	.verdi {
		border: 1px solid var(--line);
		background: var(--bg);
		border-radius: 8px;
		font-size: 0.78rem;
		padding: 0.28rem 0.5rem;
		font-variant-numeric: tabular-nums;
	}
	.verdi:hover {
		border-color: var(--accent);
	}
	.slidere {
		display: grid;
		gap: 0.45rem;
		padding: 0.75rem 0.9rem 0.9rem;
		margin-top: auto;
	}
	.slidere label {
		display: grid;
		grid-template-columns: 4.2rem 1fr;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.78rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.slidere input[type='range'] {
		width: 100%;
		accent-color: var(--accent);
	}
	.fibknapper {
		display: flex;
		gap: 0.25rem;
		flex-wrap: wrap;
	}
	.fib {
		border: 1px solid var(--line);
		background: var(--bg);
		border-radius: 6px;
		font-size: 0.72rem;
		padding: 0.15rem 0.4rem;
		color: var(--muted);
	}
	.fib.aktiv {
		background: var(--ink);
		color: var(--bg);
		border-color: var(--ink);
	}
	.toast {
		position: absolute;
		top: 0.6rem;
		right: 0.6rem;
		background: var(--ink);
		color: var(--bg);
		font-size: 0.72rem;
		padding: 0.15rem 0.5rem;
		border-radius: 999px;
	}
	.mock {
		border: 1px solid;
		border-radius: var(--radius);
		padding: 1.6rem;
		display: grid;
		gap: 0.75rem;
	}
	.mock h3 {
		margin: 0;
		font-size: 1.35rem;
	}
	.mock p {
		margin: 0;
		max-width: 42rem;
	}
	.mock-badge {
		justify-self: start;
		font-size: 0.72rem;
		padding: 0.2rem 0.6rem;
		border-radius: 999px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.mock-rad {
		display: flex;
		gap: 0.6rem;
		flex-wrap: wrap;
		margin-top: 0.35rem;
	}
	.mock-knapp {
		border: none;
		border-radius: 10px;
		padding: 0.6rem 1.1rem;
		font-weight: 600;
	}
	.eksportgrid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
		gap: 1rem;
	}
	.eksporthlokk {
		border: 1px solid var(--line);
		border-radius: 12px;
		overflow: hidden;
	}
	.hlokkhode {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.55rem 0.85rem;
		background: var(--bg);
		border-bottom: 1px solid var(--line);
	}
	.hlokkhode h3 {
		margin: 0;
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--muted);
	}
	.hlokkhode button {
		border: 1px solid var(--line);
		background: var(--surface);
		border-radius: 8px;
		font-size: 0.78rem;
		padding: 0.25rem 0.65rem;
	}
	.hlokkhode button:hover {
		border-color: var(--accent);
	}
	.eksporthlokk pre {
		margin: 0;
		padding: 0.85rem;
		font-size: 0.76rem;
		line-height: 1.6;
		overflow-x: auto;
		max-height: 14rem;
		font-family: 'SF Mono', ui-monospace, 'Cascadia Code', Menlo, monospace;
	}
	.nedlasting {
		display: flex;
		gap: 0.6rem;
		align-items: center;
		flex-wrap: wrap;
		margin-top: 1.25rem;
	}
	.hovedknapp {
		background: var(--ink);
		color: var(--bg);
		border: none;
		border-radius: 10px;
		padding: 0.65rem 1.2rem;
		font-weight: 600;
	}
	.hovedknapp:hover {
		background: var(--accent);
	}
	.filnavn {
		color: var(--muted);
		font-size: 0.85rem;
		font-family: ui-monospace, Menlo, monospace;
	}
	footer {
		color: var(--muted);
		font-size: 0.85rem;
		border-top: 1px solid var(--line);
		padding-top: 1.25rem;
	}
	.globaltoast {
		position: fixed;
		bottom: 1.25rem;
		left: 50%;
		transform: translateX(-50%);
		background: var(--ink);
		color: var(--bg);
		padding: 0.55rem 1.1rem;
		border-radius: 999px;
		font-size: 0.85rem;
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.15);
	}
	@media (max-width: 640px) {
		main {
			padding: 1.5rem 0.9rem 3rem;
		}
		.kort {
			padding: 1.1rem;
		}
	}
</style>
