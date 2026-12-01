# Pathway Diagrams · 途徑圖解

Clickable pathway diagrams for cell biology, a sibling of [Cell Atlas](https://isaac070405.github.io/cell-atlas/) in the Human Biology platform. It lives in the `site/pathways/` folder of [Diagrams](https://github.com/isaac070405/Diagrams) and is a separate page from the editor for drawing your own figures. Every part of a diagram has a card and a source chip, in English, Traditional Chinese (繁體中文) or both.

## Diagrams (12) and pages (1)

| Group | Diagram | `?diagram=` |
| --- | --- | --- |
| Energy metabolism | Electron transport chain | `etc-pathway` |
| | Cellular respiration: glycolysis and the TCA cycle | `respiration` |
| | Electron flow through the respiratory chain, centre by centre (complex I distances measured in PDB 5XTD) | `electron-path` |
| Photosynthesis | The light reactions (PSII, cytochrome b6f, PSI, ATP synthase, ferredoxin) | `photosynthesis-light` |
| | C3 plants and the Calvin cycle, with photorespiration | `calvin-c3` |
| | C4 plants and the CO₂ pump (mesophyll and bundle sheath) | `c4-pathway` |
| Chemosynthesis | Hydrogen sulfide (sulfur-oxidising bacteria and vent symbionts) | `chemo-sulfide` |
| | Methane (methanotrophs) | `chemo-methane` |
| Gene expression | Protein synthesis: transcription and translation | `protein-synthesis` |
| Cell death and signalling | Apoptosis: extrinsic and intrinsic pathways | `apoptosis` |
| | Adrenergic receptor signalling | `adrenergic` |
| Digestion | Digestion and absorption in the small intestine | `nutrient-absorption` |

One full page sits beside the diagrams in the Digestion group of the menu:

| Group | Page | Address |
| --- | --- | --- |
| Digestion | Nutrient absorption and fate: villus map, enterocyte views, gut hormone signalling and a body model with 10 organs (104 PubMed-checked references) | `nutrient-fate/` (`?diagram=nutrient-fate` redirects to it) |

The diagram parts link to it with `page:nutrient-fate#<view>` keys, for example `page:nutrient-fate#fat`. The page links back to the diagram and to the Cell Atlas enterocyte. It is a self-contained file with its own text and references, so `check-data.mjs` checks only that the page exists and that every `page:` key names a page.

`?diagram=electron-path&sel=n3` opens a diagram with one part selected.

## Run it

Static page, no build step. Online: https://isaac070405.github.io/Diagrams/pathways/. Locally, browsers block `fetch` from `file://`, so serve this folder:

```
python3 -m http.server 8000
```

then open http://localhost:8000/. Check the data with `node scripts/check-data.mjs`.

## Files

| Path | Purpose |
| --- | --- |
| `index.html`, `js/app.js` | Page shell: menu, diagram, parts list, card and sources, language and theme switches |
| `js/diagram.js` | Draws one diagram from the data as SVG |
| `js/i18n.js`, `data/i18n.json` | EN / 繁 / 雙語 switch and interface text |
| `data/diagrams.json` | Groups and diagrams: parts, arrows, labels, text in `en` and `zh-Hant` |
| `data/citations.json` | Source registry; every part cites entries here |
| `scripts/check-data.mjs` (run `node scripts/check-data.mjs` here) | Gate: citations exist and are verified, ids unique, links valid, arrows inside the canvas, every text in both languages |

## Adding a diagram

Add an entry to `data/diagrams.json`: a `viewBox`, `nodes` (boxes, ellipses with `kind: "carrier"`, or `kind: "region"` backdrops), `edges` (polylines with a `type`, drawn behind the nodes), `labels`, `legend` and `cite`. Each node needs `name`, `text` in both languages and at least one `cite`. A node `link` can be `diag:<id>` (stays in the page), `pdb:<ID>` or `pdb:<ID>#<tour point>` or `cell:<id>` (open the Cell Atlas in a new tab). Then add each new source to `data/citations.json` with `status: "verified"` only after reading it or checking it in a reference database. A source with no DOI or link is shown as plain text.

## Sources and limits

- Diagrams are textbook-style schematics, not to scale, with no measured values. The one exception is the complex I row of `electron-path`, whose edge-to-edge distances between cofactors were measured from the deposited coordinates of PDB 5XTD (cryo-EM, 3.7 Å, so about a few tenths of an ångström of error).
- Descriptions were checked against the abstracts of the cited papers. Details the abstracts do not state follow textbook figures, so treat them as a study aid, not a primary source.
- The chapter by Chan (2003) and the chapter by Bender (2003) are cited from copies read directly, and have no DOI link.

## Licence

MIT, as in the `LICENSE` of the repository. Fonts load from Google Fonts. Structures are viewed in the Cell Atlas, which loads them from RCSB PDB.
