# Fibonacci-palett

En liten webapp som genererer harmoniske fargepaletter fra **én inputfarge**, etter
Fibonacci-metoden fra Instagram-reellen _«Fibonacci sequence to make your color palette»_.

## Hvordan metoden fungerer

- **Fibonacci-verdibanken**: `1 1 2 3 5 8 13 21 34 55 89 144` brukes som verdier for metning,
  lysstyrke og hue-rotasjoner.
- **Golden angle**: hue roteres **144°** mellom roller (golden angle-tilnærmingen — samme
  sprang som reellen bruker, f.eks. 300° + 144° = 84°).
- **Metning/lysstyrke** settes til Fibonacci-tall oppfattet som prosenter (13 %, 21 %, 34 %,
  55 %, 70 %, 81 %, 89 %, 100 %).
- **Roller**: Primary (inputfargen), Text, Background, Accent (+144°), pluss Muted (+55°)
  og Surface som ekstra støtteroller.
- **WCAG-kontrast**: kontrasten mellom tekst- og bakgrunnsfarge beregnes (relative luminance),
  vises med AA/AAA-badge, og justeres automatisk (ljosstyrke) hvis den er under 4,5 : 1.

## Funksjoner

- Color-picker, hex-input, tilfeldig farge og «gjenopprett fra reellen»-preset
- Store swatch-kort med HEX / RGB / HSL / OKLCH — klikk for å kopiere
- Slidere for metning/lysstyrke per rolle med Fibonacci-prosent-snarveier
- Live-forhåndsvisning (overskrift, brødtekst, knapper)
- Eksport: CSS custom properties, Tailwind v4 `@theme`, Tailwind v3 config, JSON,
  rå lister (HEX/RGB/HSL/OKLCH), **.ase** (Adobe Swatch Exchange) og **.gpl** (GIMP)

## Lokal utvikling

```sh
npm install
npm run dev      # dev-server
npm run test     # vitest (fargematematikk, ASE roundtrip, eksport)
npm run build    # statisk bygg til build/
npm run preview  # forhåndsvis bygg
```

## Deploy

Ved push til `main` bygger GitHub Actions prosjektet og publiserer til GitHub Pages
med de offisielle `actions/upload-pages-artifact` + `actions/deploy-pages`-stegene.
Base path er satt til `/fibonacci-palette` i `svelte.config.js` slik at alt passer
under repoet sitt Pages-subpath.

> **Engangs-oppsett:** GitHub tillater ikke at `GITHUB_TOKEN` oppretter en Pages-site
> via API. Aktiver én gang i repoet: *Settings → Pages → Build and deployment →
> Source: **GitHub Actions***. Etter det deployer hver push til `main` automatisk
> (workflowen kan også trigges manuelt via *Run workflow*).

Live: <https://arnstadfredrik.github.io/fibonacci-palette/>
