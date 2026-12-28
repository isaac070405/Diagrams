# Changelog

All notable changes to Diagram Workspace are listed here, newest first.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Mind map (52): curved branches around a central idea, numbered clockwise; branch colours; drag a branch with everything on it; lock a branch or the whole map so dragging and later edits leave it in place. Library in `source/src/lib/mindmap.js`, tests in `node tests/mindmap.test.cjs`.

- Pedigree (04): a family tree version with no health or genetic information. Each person is a square, circle or diamond with a space inside for a photo and a name and birth date below (write-in lines when empty). Relationships: married, divorced, consanguineous, unmarried partners, fraternal and identical twins, adopted in and adopted out, deceased. Generations run top to bottom, elder to younger; siblings run left to right by birth date. Starting points "Family tree" and "Family tree: write-in". Library in `source/src/lib/family.js`, tests in `node tests/family.test.cjs`.

- Chemical and biological equations (51): species as text, shapes or SMILES structures with status symbols; arrows toward product, substrate or equilibrium (several per pair); enzyme or catalyst, cofactor pairs and conditions (temperature, pressure, pH, concentration, absorbance) with unit conversion; linear, cycle and branch layouts; and a LaTeX to Unicode or rich text converter. Library in `source/src/lib/reaction.js`, tests in `node tests/reaction.test.cjs`.

- Pathway Diagrams (`site/pathways/`, 12 clickable diagrams) removed. They moved to Cell Atlas as the Metabolic Pathway Diagram (`metabolic/`, 11 diagrams; the Digestion diagram is replaced by the Absorption part of the Cell level).

- Nutrition science, a new group on the home page, with two editors:
  - Macronutrient triangle (49): the macronutrient template moved here from the ternary plot, plus the AU/NZ acceptable macronutrient distribution range and a diet-change path.
  - Nutritional geometry (50): nutrient space for nutritional ecology with food rails, an intake target, feeding paths, deficit and excess arrows and zones, an equal-energy line, and a performance landscape (peak or gradient) as colour bands and contours. Eight templates, including homeostatic regulation (regulated against unregulated intakes on four foods).

- Icon library (12a): rename and delete any group, with the choice to move its icons or delete them. Edit icon renames an icon, moves it to another group or replaces its image. Built-in icons can be deleted and restored; the icon files are never changed.

- Icon editor (12b), opened from Edit icon in the library: remove a colour or the background, erase by brush or lasso, crop or trim margins, with undo and redo. Save replaces the icon or files a copy as a new icon.

- Shared icon picker: the library grid is now one component used by the Icon library, the Icon editor (when opened without an icon, and from Choose another icon) and later diagrams.

### Changed

- Ternary plot (15): the macronutrient template moved to the Macronutrient triangle (49). Saved ternary sheets keep their data.

- Timeline (14): a "Stages (no dates)" scale with free-text labels and drag reorder.
- 12 editors folded into 6 merged ones (48 to 36 types). See `docs/flexibility-project.md`.

### Fixed

- App icon links (favicon, home-screen icon, web manifest) are back on the home page. The 17 December rebuild had removed them. `source/scripts/publish-site.cjs` now adds them after each build.

## [1.1.0] - 2026-11-15

The workspace grows from 21 to 48 diagram types, with an icon library, many editor improvements and accessibility fixes.

### Added

- 27 diagram types (22 to 48):
  - Methods and measurement: experimental workflow (22), well plate labelling (23), gels and blots (24), contour plot (25), belt transect and kite diagram (26), treemap (27), radar chart (28), box plot (35), bar chart with error bars (37), clustered heatmap (38), Venn diagram (39), scatter plot with regression (40), Sankey diagram (42), PCA plot (46).
  - Evidence and clinical (a new group on the home page): PRISMA 2020 flow diagram (29), forest plot (30), Kaplan-Meier survival curve (31), CONSORT flow diagram (32), ROC curve (33), Bland-Altman plot (34), funnel plot with Egger's test (44).
  - Cells and measurement and ecology: volcano plot (36), enzyme kinetics (41), standard curve (43), pie and donut chart (45), rarefaction and species accumulation (47), growth curve (48).
- An icon library of 80 BioRender icons in 7 groups, on the home page and inside Biological pathway, with Add icon and Add group (credits in `site/icons/CREDITS.md`).
- Histological image: stain and colour sliders, multi-panel layout, calibrated grid, crop and rotate presets, spline contour and intensity profile.
- Gradient bar: a line-only style, a colour-stop editor and four more templates.
- Food web: curved arrows, hover path highlight, a hydrothermal vent template, accordions, themes, a link linter, a snap grid and crossing reduction.
- Biological pathway: sidebar ordered by workflow, a Blank Template, more typefaces and text colours, and a typeface and colour for each node.
- Copy as PNG or SVG in every editor.
- Community files: ACCESSIBILITY, CHANGELOG, CITATION, CODE_OF_CONDUCT, CONTRIBUTING, LICENSE, SECURITY, SUPPORT and THIRD_PARTY_NOTICES.
- Tests for the statistics behind the new diagrams (`source/tests/`), including exact reference values.

### Changed

- The Scale bar diagram is now Histological image.
- Biological pathway no longer has the Claude first-draft bridge.
- The CI build job now builds the site.

### Fixed

- Accessibility: 44 px targets, main landmarks, chip roles, focus rules and keyboard access for series, steps and pathway links.
- A browser download is used when the Claude downloads capability is missing.

## [Earlier work]

Changes before this file existed are in the
[commit history](https://github.com/isaac070405/Diagrams/commits/main) and the pull requests.
The workspace had 26 diagram types, an 80-icon library, and PNG, SVG and JPEG export.
