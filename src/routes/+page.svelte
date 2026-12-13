<script lang="ts">
	import { tick } from 'svelte';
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
		PALETTE_METHODS,
		ROLE_ORDER,
		contrastRatio,
		fmtHsl,
		fmtOklch,
		fmtRgb,
		generatePalette,
		methodById,
		randomHex,
		type PaletteMethodId,
		type RoleName
	} from '$lib/palette';

	const PRESET_INPUT = '#e91e63';

	let inputHex = $state(PRESET_INPUT);
	let hexfelt = $state(PRESET_INPUT);
	let feil = $state('');
	let metodeId = $state<PaletteMethodId>('fibonacci');
	let brukJusterteVerdier = $state(false);
	let verdier = $state<Record<RoleName, { s: number; l: number }>>({
		Primary: { s: 81, l: 55 },
		Text: { s: 21, l: 13 },
		Background: { s: 13, l: 97 },
		Accent: { s: 89, l: 55 },
		Muted: { s: 34, l: 70 },
		Surface: { s: 21, l: 91 }
	});
	let aktivTab = $state('css');
	let stripeKopiert = $state('');
	let toast = $state('');
	let toastTid: ReturnType<typeof setTimeout> | undefined;
	let stripeTid: ReturnType<typeof setTimeout> | undefined;

	const NORSK_NAVN: Record<RoleName, string> = {
		Primary: 'Primærfarge',
		Text: 'Tekstfarge',
		Background: 'Bakgrunnsfarge',
		Accent: 'Aksentfarge',
		Muted: 'Dempet farge',
		Surface: 'Overflatefarge'
	};

	const metode = $derived(methodById(metodeId));

	const palett = $derived.by(() => {
		try {
			return generatePalette(inputHex, {
				method: metodeId,
				adjustments: brukJusterteVerdier ? verdier : undefined
			});
		} catch {
			return generatePalette(PRESET_INPUT);
		}
	});

	const swatcher = $derived(
		ROLE_ORDER.map((rolle) => {
			const s = palett[
				rolle.toLowerCase() as 'primary' | 'text' | 'background' | 'accent' | 'muted' | 'surface'
			];
			const verdi = brukJusterteVerdier ? verdier[rolle] : { s: s.hsl.s, l: s.hsl.l };
			return { rolle, ...s, verdi, nameNorwegian: NORSK_NAVN[rolle] };
		})
	);

	const stem = $derived(fileStem(palett.input));

	const eksportTabber = $derived([
		{ id: 'css', label: 'CSS', tekst: toCssVars(palett) },
		{ id: 'tw4', label: 'Tailwind v4', tekst: toTailwindV4(palett) },
		{ id: 'tw3', label: 'Tailwind v3', tekst: toTailwindV3(palett) },
		{ id: 'json', label: 'JSON', tekst: toJson(palett) },
		...rawFormats(palett).map((f) => ({ id: f.key, label: f.label, tekst: f.text }))
	]);

	const aktivTabTekst = $derived(
		eksportTabber.find((t) => t.id === aktivTab)?.tekst ?? eksportTabber[0].tekst
	);

	/** Sort tekst (nesten svart/hvit) med best mulig kontrast mot en farge. */
	function lesbarPaa(hex: string): string {
		return contrastRatio(hex, '#000000') >= contrastRatio(hex, '#ffffff') ? '#0f0e0f' : '#ffffff';
	}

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
	}

	function fraVelger(e: Event) {
		brukHex((e.target as HTMLInputElement).value);
	}

	function tilfeldig() {
		brukJusterteVerdier = false;
		brukHex(randomHex());
	}

	function velgMetode(id: PaletteMethodId) {
		metodeId = id;
		brukJusterteVerdier = false;
	}

	async function skrivTilUtklipp(tekst: string) {
		try {
			await navigator.clipboard.writeText(tekst);
		} catch {
			// fallback for kontekster uten clipboard-API
			const ta = document.createElement('textarea');
			ta.value = tekst;
			ta.setAttribute('readonly', '');
			ta.style.cssText = 'position:fixed;top:0;opacity:0';
			document.body.appendChild(ta);
			ta.select();
			try {
				document.execCommand('copy');
			} finally {
				ta.remove();
			}
		}
	}

	function kopierStripe(rolle: string, hex: string) {
		skrivTilUtklipp(hex);
		clearTimeout(stripeTid);
		stripeKopiert = rolle;
		stripeTid = setTimeout(() => {
			if (stripeKopiert === rolle) stripeKopiert = '';
		}, 1600);
	}

	function kopier(tekst: string, id: string) {
		skrivTilUtklipp(tekst);
		clearTimeout(toastTid);
		toast = id;
		toastTid = setTimeout(() => {
			if (toast === id) toast = '';
		}, 1600);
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

	function kontrastBadge(ratio: number): { label: string; ok: boolean } {
		if (ratio >= 7) return { label: 'AAA', ok: true };
		if (ratio >= 4.5) return { label: 'AA', ok: true };
		if (ratio >= 3) return { label: 'AA (stor tekst)', ok: false };
		return { label: 'Sviktende', ok: false };
	}

	function tabKey(e: KeyboardEvent, id: string) {
		const ids = eksportTabber.map((t) => t.id);
		let i = ids.indexOf(id);
		if (e.key === 'ArrowRight') i = (i + 1) % ids.length;
		else if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
		else if (e.key === 'Home') i = 0;
		else if (e.key === 'End') i = ids.length - 1;
		else return;
		e.preventDefault();
		aktivTab = ids[i];
		void tick().then(() => document.getElementById(`tab-${ids[i]}`)?.focus());
	}
</script>

<svelte:head>
	<title>Fibonacci-palett — fargepalett fra én farge</title>
	<meta
		name="description"
		content="Generer harmoniske fargepaletter fra én inputfarge med Fibonacci-, golden angle- og klassiske fargeteori-metoder."
	/>
</svelte:head>

<main>
	<!-- Trinn 1: landingside -->
	<section class="hero" style="--tint: {palett.input}">
		<p class="kicker">Fibonacci-palett</p>
		<h1>Én farge. En hel palett.</h1>
		<p class="undertekst">
			Velg en farge — få seks harmoniske roller, klare til bruk. Åtte metoder fra klassisk
			fargeteori, alltid med WCAG-sikker tekstkontrast.
		</p>
		<div class="velger-rad">
			<label class="velger">
				<input type="color" value={palett.input} oninput={fraVelger} aria-label="Fargevelger" />
			</label>
			<label class="hexfelt">
				<span>Hex</span>
				<input
					type="text"
					bind:value={hexfelt}
					onchange={() => brukHex(hexfelt)}
					placeholder="#e91e63"
					aria-label="Hex-verdi"
					spellcheck="false"
				/>
			</label>
			<button type="button" class="dempetknapp" onclick={tilfeldig}>Tilfeldig farge</button>
		</div>
		{#if feil}
			<p class="feil" role="alert">{feil}</p>
		{/if}
	</section>

	<div class="innhold">
		<section class="metoder" aria-label="Palettmetode">
			<h2>Metode</h2>
			<div class="piller" role="group" aria-label="Velg palettmetode">
				{#each PALETTE_METHODS as m (m.id)}
					<button
						type="button"
						class="pill"
						class:aktiv={metodeId === m.id}
						aria-pressed={metodeId === m.id}
						onclick={() => velgMetode(m.id)}
					>
						{m.label}
					</button>
				{/each}
			</div>
			<p class="metode-beskrivelse" aria-live="polite">{metode.beskrivelse}</p>
		</section>
	</div>

	<section class="striper" aria-label="Paletten — klikk på en stripe for å kopiere hex-koden">
		{#each swatcher as s (s.rolle)}
			<button
				type="button"
				class="stripe"
				style="--sw: {s.hex}; --sw-tekst: {lesbarPaa(s.hex)}"
				onclick={() => kopierStripe(s.rolle, s.hex)}
				aria-label="Kopier hex-koden {s.hex} for {s.nameNorwegian}"
			>
				<span class="stripe-navn">{s.nameNorwegian}</span>
				<span class="stripe-hex">{s.hex}</span>
				<span class="stripe-feedback" class:synlig={stripeKopiert === s.rolle} role="status"
					>Kopiert!</span
				>
			</button>
		{/each}
	</section>

	<div class="innhold">
		<section class="mockseksjon" aria-label="Forhåndsvisning">
			<div
				class="mock"
				style="background: {palett.background.hex}; border-color: {palett.surface.hex}"
			>
				<span
					class="mock-badge"
					style="background: {palett.primary.hex}; color: {lesbarPaa(palett.primary.hex)}"
				>
					{metode.label}
				</span>
				<h3 style="color: {palett.text.hex}">Farger som fungerer sammen</h3>
				<p style="color: {palett.text.hex}">
					Hver rolle har en funksjon: tekst, bakgrunn, aksent og overflater. Paletten holder seg
					harmonisk — og tekstkontrasten justeres alltid automatisk til WCAG AA.
				</p>
				<div class="mock-rad">
					<button
						type="button"
						class="mock-knapp"
						style="background: {palett.accent.hex}; color: {lesbarPaa(palett.accent.hex)}"
					>
						Aksentknapp
					</button>
					<button
						type="button"
						class="mock-knapp sekundaer"
						style="background: {palett.surface.hex}; color: {palett.text.hex}; border-color: {palett
							.muted.hex}"
					>
						Sekundærknapp
					</button>
				</div>
			</div>
			<a class="cta" href="#koder">Se koder og eksporter ↓</a>
		</section>

		<!-- Trinn 2: koder og eksport -->
		<section id="koder" class="steg2" aria-label="Koder og eksport">
			<h2>Koder og eksport</h2>

			<div class="rollekoder">
				{#each swatcher as s (s.rolle)}
					<div class="rollekort">
						<div class="rollehode" style="background: {s.hex}; color: {lesbarPaa(s.hex)}">
							<span class="rolle-navn">{s.nameNorwegian}</span>
							<span class="rolle-engelsk">{s.rolle}</span>
						</div>
						<div class="rolleverdier">
							<button type="button" onclick={() => kopier(s.hex, s.rolle + '-hex')}>
								<span class="notasjon">HEX</span>
								<span class="verdi">{s.hex}</span>
							</button>
							<button type="button" onclick={() => kopier(fmtRgb(s.rgb), s.rolle + '-rgb')}>
								<span class="notasjon">RGB</span>
								<span class="verdi">{fmtRgb(s.rgb)}</span>
							</button>
							<button type="button" onclick={() => kopier(fmtHsl(s.hsl), s.rolle + '-hsl')}>
								<span class="notasjon">HSL</span>
								<span class="verdi">{fmtHsl(s.hsl)}</span>
							</button>
							<button type="button" onclick={() => kopier(fmtOklch(s.oklch), s.rolle + '-oklch')}>
								<span class="notasjon">OKLCH</span>
								<span class="verdi">{fmtOklch(s.oklch)}</span>
							</button>
						</div>
					</div>
				{/each}
			</div>

			<div class="kontrastlinje">
				<span>Kontrast tekst ↔ bakgrunn</span>
				<strong>{palett.textContrast.toFixed(2)} : 1</strong>
				<span
					class="badge"
					class:ok={kontrastBadge(palett.textContrast).ok}
					class:svikt={!kontrastBadge(palett.textContrast).ok}
				>
					WCAG {kontrastBadge(palett.textContrast).label}
				</span>
				{#if palett.textContrastFixed}
					<span class="fikset">
						Automatisk justert fra {palett.textContrastOriginal.toFixed(2)} : 1.
					</span>
				{/if}
			</div>

			<details class="finjuster">
				<summary>Finjustér metning og lysstyrke</summary>
				<div class="finjuster-grid">
					{#each swatcher as s (s.rolle)}
						<div class="finjuster-rad">
							<span class="finjuster-navn" style="color: {palett.text.hex}">{s.rolle}</span>
							<label>
								<span>M {Math.round(s.verdi.s)}%</span>
								<input
									type="range"
									min="0"
									max="100"
									value={s.verdi.s}
									style="--slider-progress: {Math.round(s.verdi.s)}%; --slider-fill: {s.hex}"
									oninput={(e) => {
										brukJusterteVerdier = true;
										verdier = {
											...verdier,
											[s.rolle]: { ...s.verdi, s: +(e.target as HTMLInputElement).value }
										};
									}}
									aria-label="Metning for {s.nameNorwegian}"
								/>
							</label>
							<label>
								<span>L {Math.round(s.verdi.l)}%</span>
								<input
									type="range"
									min="0"
									max="100"
									value={s.verdi.l}
									style="--slider-progress: {Math.round(s.verdi.l)}%; --slider-fill: {s.hex}"
									oninput={(e) => {
										brukJusterteVerdier = true;
										verdier = {
											...verdier,
											[s.rolle]: { ...s.verdi, l: +(e.target as HTMLInputElement).value }
										};
									}}
									aria-label="Lysstyrke for {s.nameNorwegian}"
								/>
							</label>
							<div class="fibknapper" role="group" aria-label="Fibonacci-prosenter for {s.rolle}">
								{#each FIB_PERCENTS as fib (fib)}
									<button
										type="button"
										class="fib"
										class:aktiv={Math.round(s.verdi.s) === fib || Math.round(s.verdi.l) === fib}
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
					{/each}
				</div>
			</details>

			<h3 class="eksport-tittel">Eksport</h3>
			<div class="tablist" role="tablist" aria-label="Eksportformat">
				{#each eksportTabber as t (t.id)}
					<button
						type="button"
						role="tab"
						id="tab-{t.id}"
						aria-selected={aktivTab === t.id}
						tabindex={aktivTab === t.id ? 0 : -1}
						onclick={() => (aktivTab = t.id)}
						onkeydown={(e) => tabKey(e, t.id)}
					>
						{t.label}
					</button>
				{/each}
			</div>
			{#each eksportTabber as t (t.id)}
				<div
					role="tabpanel"
					id="panel-{t.id}"
					aria-labelledby="tab-{t.id}"
					tabindex={aktivTab === t.id ? 0 : -1}
					hidden={aktivTab !== t.id}
				>
					<div class="panelinnhold">
						<pre>{t.tekst}</pre>
						<div class="panelhandling">
							<button type="button" onclick={() => kopier(t.tekst, 'eksport-' + t.id)}>
								Kopier {t.label}
							</button>
						</div>
					</div>
				</div>
			{/each}

			<div class="nedlasting">
				<button type="button" class="hovedknapp" onclick={lastNedAse}>Last ned .ase</button>
				<button type="button" class="hovedknapp" onclick={lastNedGpl}>Last ned .gpl</button>
				<span class="filnavn">palette-{stem}.ase / palette-{stem}.gpl</span>
			</div>
		</section>

		<footer>
			<p>
				Metoder: Fibonacci (hue i Fibonacci-grader, S/L fra Fibonacci-prosentene), golden angle
				(137,5° per trinn), komplementær, splittkomplementær, analog, triadisk, tetradisk og
				monokrom. Tekst/bakgrunn-kontrast justeres alltid automatisk til WCAG AA (4,5 : 1). Basert
				på Instagram-reellen «Fibonacci sequence to make your color palette».
			</p>
		</footer>
	</div>
</main>

<div class="toast" class:synlig={toast !== ''} role="status">✓ Kopiert til utklippstavlen</div>

<style>
	/* ---------- Hero ---------- */
	.hero {
		--tint-flate: color-mix(in oklab, var(--tint) 14%, #faf8f7);
		background: linear-gradient(180deg, var(--tint-flate) 0%, #faf8f7 100%);
		text-align: center;
		padding: 5rem 1.25rem 4rem;
		display: grid;
		justify-items: center;
		gap: 0.9rem;
	}
	.kicker {
		margin: 0;
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #6f666b;
	}
	.hero h1 {
		margin: 0;
		font-size: clamp(2.1rem, 5.5vw, 3.4rem);
		letter-spacing: -0.02em;
		color: #241f22;
	}
	.undertekst {
		margin: 0;
		max-width: 34rem;
		color: #4d4649;
		font-size: 1.05rem;
	}
	.velger-rad {
		margin-top: 1.1rem;
		display: flex;
		gap: 0.8rem;
		align-items: end;
		flex-wrap: wrap;
		justify-content: center;
	}
	.velger input {
		width: 72px;
		height: 56px;
		border: 1px solid #d8d1d4;
		border-radius: 12px;
		background: #ffffff;
		padding: 3px;
		cursor: pointer;
		display: block;
	}
	.hexfelt {
		display: grid;
		gap: 0.3rem;
		font-size: 0.78rem;
		color: #6f666b;
		text-align: left;
	}
	.hexfelt input {
		width: 10rem;
		padding: 0.65rem 0.8rem;
		border: 1px solid #d8d1d4;
		border-radius: 12px;
		background: #ffffff;
		color: #241f22;
	}
	.dempetknapp {
		border: 1px solid #d8d1d4;
		background: #ffffff;
		color: #241f22;
		border-radius: 12px;
		padding: 0.65rem 0.95rem;
		transition: border-color 0.15s ease;
	}
	.dempetknapp:hover {
		border-color: #a89fa4;
	}
	.feil {
		color: #8f1d16;
		background: #ffffff;
		margin: 0;
		padding: 0.2rem 0.7rem;
		border-radius: 8px;
		font-size: 0.9rem;
	}

	/* ---------- Metodepiller ---------- */
	.innhold {
		max-width: 1080px;
		margin: 0 auto;
		padding: 0 1.25rem;
	}
	.metoder {
		padding-top: 2.5rem;
	}
	.metoder h2,
	.steg2 h2 {
		margin: 0 0 0.9rem;
		font-size: 0.8rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: #6f666b;
	}
	.piller {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}
	.pill {
		border: 1px solid #d8d1d4;
		background: #ffffff;
		color: #241f22;
		border-radius: 999px;
		padding: 0.42rem 0.95rem;
		font-size: 0.9rem;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}
	.pill:hover {
		border-color: #a89fa4;
	}
	.pill.aktiv {
		background: #241f22;
		border-color: #241f22;
		color: #faf8f7;
	}
	.metode-beskrivelse {
		margin: 0.7rem 0 0;
		color: #6f666b;
		font-size: 0.92rem;
	}

	/* ---------- Palettstriper ---------- */
	.striper {
		margin-top: 1.75rem;
		display: flex;
		flex-direction: column;
	}
	.stripe {
		position: relative;
		display: flex;
		align-items: center;
		gap: 1rem;
		width: 100%;
		min-height: clamp(3.4rem, 8.5vh, 5.6rem);
		border: none;
		background: var(--sw);
		color: var(--sw-tekst);
		padding: 0 1.4rem;
		transition: filter 0.15s ease;
	}
	.stripe:hover {
		filter: brightness(1.06);
	}
	.stripe:focus-visible {
		outline: 3px solid var(--sw-tekst);
		outline-offset: -3px;
	}
	.stripe-navn {
		font-weight: 600;
		font-size: 0.95rem;
	}
	.stripe-hex {
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.88rem;
		font-variant-numeric: tabular-nums;
		opacity: 0;
		transform: translateX(-4px);
		transition:
			opacity 0.15s ease,
			transform 0.15s ease;
	}
	.stripe:hover .stripe-hex,
	.stripe:focus-visible .stripe-hex {
		opacity: 1;
		transform: none;
	}
	@media (hover: none) {
		.stripe-hex {
			opacity: 1;
			transform: none;
		}
	}
	.stripe-feedback {
		margin-left: auto;
		font-size: 0.8rem;
		font-weight: 600;
		background: rgb(0 0 0 / 0.28);
		color: #ffffff;
		padding: 0.18rem 0.65rem;
		border-radius: 999px;
		opacity: 0;
		transition: opacity 0.15s ease;
	}
	.stripe-feedback.synlig {
		opacity: 1;
	}

	/* ---------- Mock ---------- */
	.mockseksjon {
		padding: 2.75rem 0 1rem;
		display: grid;
		gap: 1.5rem;
		justify-items: start;
	}
	.mock {
		width: 100%;
		border: 1px solid;
		border-radius: var(--radius);
		padding: 1.9rem;
		display: grid;
		gap: 0.8rem;
	}
	.mock h3 {
		margin: 0;
		font-size: 1.4rem;
	}
	.mock p {
		margin: 0;
		max-width: 42rem;
	}
	.mock-badge {
		justify-self: start;
		font-size: 0.72rem;
		font-weight: 600;
		padding: 0.22rem 0.65rem;
		border-radius: 999px;
		letter-spacing: 0.05em;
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
		padding: 0.6rem 1.15rem;
		font-weight: 600;
	}
	.mock-knapp.sekundaer {
		border: 1px solid;
	}
	.cta {
		display: inline-block;
		background: #241f22;
		color: #faf8f7;
		text-decoration: none;
		border-radius: 999px;
		padding: 0.7rem 1.4rem;
		font-weight: 600;
		transition: background-color 0.15s ease;
	}
	.cta:hover {
		background: #454043;
	}

	/* ---------- Steg 2 ---------- */
	.steg2 {
		padding: 3rem 0 1rem;
		border-top: 1px solid var(--line);
		margin-top: 2.25rem;
	}
	.rollekoder {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
		gap: 1rem;
	}
	.rollekort {
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.rollehode {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding: 0.85rem 1rem;
	}
	.rolle-navn {
		font-weight: 600;
	}
	.rolle-engelsk {
		font-size: 0.78rem;
		opacity: 0.85;
	}
	.rolleverdier {
		display: grid;
	}
	.rolleverdier button {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: baseline;
		padding: 0.55rem 1rem;
		background: var(--surface);
		border: none;
		border-top: 1px solid var(--line);
		font-variant-numeric: tabular-nums;
		transition: background-color 0.15s ease;
	}
	.rolleverdier button:hover {
		background: #f3efee;
	}
	.notasjon {
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		color: #6f666b;
	}
	.verdi {
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.82rem;
		color: #241f22;
	}

	.kontrastlinje {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		flex-wrap: wrap;
		margin: 1.5rem 0 0;
		color: #4d4649;
		font-size: 0.95rem;
	}
	.kontrastlinje strong {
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
		color: #8f1d16;
	}
	.fikset {
		color: #6f666b;
		font-size: 0.88rem;
	}

	.finjuster {
		margin-top: 1.5rem;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--surface);
	}
	.finjuster summary {
		cursor: pointer;
		padding: 0.9rem 1.1rem;
		font-weight: 600;
		color: #241f22;
	}
	.finjuster-grid {
		display: grid;
		gap: 1rem;
		padding: 0.5rem 1.1rem 1.2rem;
	}
	.finjuster-rad {
		display: grid;
		gap: 0.4rem;
	}
	.finjuster-navn {
		font-size: 0.85rem;
		font-weight: 600;
	}
	.finjuster-rad label {
		display: grid;
		grid-template-columns: 4.4rem 1fr;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.78rem;
		color: #6f666b;
		font-variant-numeric: tabular-nums;
	}

	/* Sliders etter native range-input-mønsteret */
	.finjuster-rad input[type='range'] {
		--slider-track-size: 0.5rem;
		--slider-thumb-size: 1.2rem;
		--slider-track-color: #ddd6d9;
		appearance: none;
		-webkit-appearance: none;
		width: 100%;
		height: 2.4rem;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: pointer;
	}
	.finjuster-rad input[type='range']::-webkit-slider-runnable-track {
		block-size: var(--slider-track-size);
		border: 0;
		border-radius: 999px;
		background: linear-gradient(
			to right,
			var(--slider-fill, #241f22) var(--slider-progress, 50%),
			var(--slider-track-color) var(--slider-progress, 50%)
		);
	}
	.finjuster-rad input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		inline-size: var(--slider-thumb-size);
		block-size: var(--slider-thumb-size);
		margin-block-start: calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2);
		border: 2px solid #ffffff;
		border-radius: 50%;
		background: var(--slider-fill, #241f22);
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.25);
	}
	.finjuster-rad input[type='range']::-moz-range-track {
		block-size: var(--slider-track-size);
		border: 0;
		border-radius: 999px;
		background: var(--slider-track-color);
	}
	.finjuster-rad input[type='range']::-moz-range-progress {
		block-size: var(--slider-track-size);
		border-radius: 999px;
		background: var(--slider-fill, #241f22);
	}
	.finjuster-rad input[type='range']::-moz-range-thumb {
		inline-size: var(--slider-thumb-size);
		block-size: var(--slider-thumb-size);
		border: 2px solid #ffffff;
		border-radius: 50%;
		background: var(--slider-fill, #241f22);
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.25);
	}
	.finjuster-rad input[type='range']:focus-visible {
		outline: 2px solid #241f22;
		outline-offset: 4px;
	}

	.fibknapper {
		display: flex;
		gap: 0.25rem;
		flex-wrap: wrap;
	}
	.fib {
		border: 1px solid var(--line);
		background: #ffffff;
		border-radius: 6px;
		font-size: 0.72rem;
		padding: 0.15rem 0.45rem;
		color: #4d4649;
	}
	.fib.aktiv {
		background: #241f22;
		color: #faf8f7;
		border-color: #241f22;
	}

	/* ---------- Eksport-tabber ---------- */
	.eksport-tittel {
		margin: 2.25rem 0 0.9rem;
		font-size: 1.05rem;
	}
	.tablist {
		display: flex;
		gap: 0.25rem;
		border-bottom: 1px solid var(--line);
		overflow-x: auto;
	}
	.tablist [role='tab'] {
		position: relative;
		flex: none;
		background: none;
		border: none;
		padding: 0.55rem 0.9rem;
		color: #6f666b;
		font-size: 0.9rem;
	}
	.tablist [role='tab']:hover {
		color: #241f22;
	}
	.tablist [aria-selected='true'] {
		color: #241f22;
		font-weight: 600;
	}
	.tablist [aria-selected='true']::after {
		content: '';
		position: absolute;
		inset: auto 0 -1px;
		border-block-end: 3px solid #c14a68;
	}
	.tablist [role='tab']:focus-visible {
		outline: 2px solid #241f22;
		outline-offset: -2px;
	}
	.panelinnhold {
		border: 1px solid var(--line);
		border-top: none;
		border-radius: 0 0 12px 12px;
		background: var(--surface);
	}
	.panelinnhold pre {
		margin: 0;
		padding: 1rem;
		font-size: 0.78rem;
		line-height: 1.6;
		overflow-x: auto;
		max-height: 16rem;
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
	}
	.panelhandling {
		display: flex;
		justify-content: end;
		padding: 0 0.85rem 0.85rem;
	}
	.panelhandling button {
		border: 1px solid var(--line);
		background: #ffffff;
		border-radius: 8px;
		font-size: 0.82rem;
		padding: 0.35rem 0.8rem;
		transition: border-color 0.15s ease;
	}
	.panelhandling button:hover {
		border-color: #a89fa4;
	}

	.nedlasting {
		display: flex;
		gap: 0.6rem;
		align-items: center;
		flex-wrap: wrap;
		margin-top: 1.5rem;
	}
	.hovedknapp {
		background: #241f22;
		color: #faf8f7;
		border: none;
		border-radius: 10px;
		padding: 0.65rem 1.2rem;
		font-weight: 600;
		transition: background-color 0.15s ease;
	}
	.hovedknapp:hover {
		background: #454043;
	}
	.filnavn {
		color: #6f666b;
		font-size: 0.85rem;
		font-family: ui-monospace, Menlo, monospace;
	}

	footer {
		margin-top: 3rem;
		color: #6f666b;
		font-size: 0.85rem;
		border-top: 1px solid var(--line);
		padding: 1.25rem 0 1rem;
	}

	.toast {
		position: fixed;
		bottom: 1.25rem;
		left: 50%;
		transform: translateX(-50%);
		background: #241f22;
		color: #faf8f7;
		padding: 0.55rem 1.1rem;
		border-radius: 999px;
		font-size: 0.85rem;
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.15);
		opacity: 0;
		transition: opacity 0.15s ease;
		pointer-events: none;
	}
	.toast.synlig {
		opacity: 1;
	}

	@media (max-width: 640px) {
		.hero {
			padding: 3.5rem 1rem 3rem;
		}
		.innhold {
			padding: 0 1rem;
		}
		.mock {
			padding: 1.3rem;
		}
		.stripe {
			padding: 0 1rem;
		}
	}
</style>
