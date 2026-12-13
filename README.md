# Fibonacci-palett

En liten webapp som genererer harmoniske fargepaletter fra **én inputfarge** — med
Fibonacci-metoden fra Instagram-reellen _«Fibonacci sequence to make your color palette»_
og syv klassiske fargeteori-metoder i tillegg.

## Slik fungerer appen

**Trinn 1 — landingsiden:** Velg en farge (fargevelger eller hex) og en metode. Paletten
vises som store, skjermfyllende swatch-striper — klikk på en stripe for å kopiere hex-koden.
Et lite visningskort (overskrift, brødtekst, knapper, badge) forhåndsviser paletten i bruk.

**Trinn 2 — «Koder og eksport»:** Alle kodene (HEX / RGB / HSL / OKLCH per rolle med
kopiering), finjustering av metning/lysstyrke per rolle, eksportfaner og nedlastinger.

## De åtte palettmetodene

Metoden bestemmer **hue-familien**; rollene beholder funksjonen sin
(Primary / Text / Background / Accent / Muted / Surface). Kontrasten mellom tekst- og
bakgrunnsfarge justeres alltid automatisk til minst WCAG AA (4,5 : 1) — for alle metoder.

1. **Fibonacci** — hue roteres i Fibonacci-grader (golden angle +144° mellom roller);
   metning/lysstyrke hentes fra Fibonacci-prosentene (13, 21, 34, 55, 70, 81, 89, 100 %).
2. **Golden angle** — hue roteres 137,5° per trinn, jevn spredning rundt fargesirkelen.
3. **Komplementær** — aksent +180°; tekst og bakgrunn nøytraliseres.
4. **Splittkomplementær** — aksent +150°, dempet +210°.
5. **Analog** — nabofarger: +30°, −30° (+15° for overflate).
6. **Triadisk** — +120° og +240° rundt basen.
7. **Tetradisk** — fire farger i kvadrat: +90°, +180°, +270°.
8. **Monokrom** — én hue, variasjon kun i metning og lysstyrke (Fibonacci-prosentene).

## Funksjoner

- Color-picker, hex-input og tilfeldig farge; hero-bakgrunnen toner subtilt i valgt farge
- Metodevelger (pill-knapper) som bytter palett umiddelbart
- Store palett-striper med hex ved hover og klikk-for-å-kopiere («Kopiert!»-feedback)
- Live-forhåndsvisning (overskrift, brødtekst, knapper, badge) stylet med paletten
- Koder per rolle: HEX / RGB / HSL / OKLCH — klikk for å kopiere
- Slidere for metning/lysstyrke per rolle med Fibonacci-prosent-snarveier
- Eksport: CSS custom properties, Tailwind v4 `@theme`, Tailwind v3 config, JSON,
  rå lister (HEX/RGB/HSL/OKLCH), **.ase** (Adobe Swatch Exchange) og **.gpl** (GIMP)

## Lokal utvikling

```sh
npm install
npm run dev      # dev-server
npm run test     # vitest (fargematematikk, alle 8 metoder, ASE roundtrip, eksport)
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
