# Diagrams

Biological and metabolic diagrams.

## Diagram Workspace

A browser editor for scientific figures: 39 diagram types for lab reports, essays and slides. Export as PNG, SVG or JPEG.

Open it online: https://isaac070405.github.io/Diagrams/

- `site/`: the built workspace. Open `site/index.html` in a browser. `pathway.html` and `icons/` must stay beside it.
- `source/`: the code. Build steps are in `source/README.md`.

Download the latest build from the Releases page.

### Pathway diagrams

`site/pathways/` holds Pathway Diagrams: 12 clickable, cited pathway diagrams for cell biology (respiration, photosynthesis in C3 and C4 plants, chemosynthesis, protein synthesis, apoptosis, signalling and digestion), in English and Traditional Chinese. Open it online at https://isaac070405.github.io/Diagrams/pathways/. It is separate from the editor, and its notes are in `site/pathways/README.md`.

Icon credits and licences are in `site/icons/CREDITS.md`.

| No. | Diagram |
|---|---|
| 01 | System Thinking Circle |
| 02 | Phylogenetic tree |
| 03 | Flow diagram (process, product, lab method) |
| 04 | Pedigree |
| 05 | Food web |
| 06 | Punnett square |
| 07 | Ecological pyramid |
| 08 | Dichotomous key |
| 09 | Iceberg model |
| 10 | Histological image |
| 11 | Gradient bar |
| 12 | Biological pathway |
| 14 | Timeline (dates or stages) |
| 15 | Ternary plot (rocks, sediments, coastal systems) |
| 16 | PK/PD compartment model |
| 17 | Curve with fit (concentration–time, dose–response, population, enzyme, standard, growth) |
| 19 | SAR scheme |
| 20 | Curly-arrow mechanism |
| 23 | Well plate labelling |
| 24 | Gels and blots |
| 25 | Contour plot |
| 26 | Belt transect and kite diagram |
| 27 | Treemap |
| 28 | Radar chart |
| 29 | PRISMA and CONSORT flow diagram |
| 30 | Forest plot |
| 31 | Kaplan-Meier survival curve |
| 33 | ROC, Bland-Altman and funnel plot |
| 35 | Bar chart and box plot |
| 36 | Volcano plot |
| 38 | Clustered heatmap |
| 39 | Venn diagram |
| 40 | Scatter plot (regression or PCA) |
| 42 | Sankey diagram |
| 45 | Pie and donut chart |
| 47 | Rarefaction and species accumulation |
| 49 | Macronutrient triangle (foods, meals and diets by % of energy; AU/NZ acceptable range) |
| 50 | Nutritional geometry (nutrient space, food rails, intake target, performance landscape) |
| 51 | Chemical and biological equations (substrates, products, cofactors, enzymes, conditions, arrows, status symbols) |

Numbers are not reused: the gaps are editors folded into another one. Old links such as `#product-flow` and saved projects open the merged editor.

## Chemical and biological equations

Reactions drawn as species joined by arrows. A species is text, a shape (rectangle, rounded, oval, diamond, parallelogram, hexagon) or a structure from SMILES, with a role (substrate, product, intermediate, cofactor) and a status symbol (s), (ℓ), (g) or (aq). Each arrow points toward the product, the substrate, both, or shows equilibrium (⇌) or two arrows (⇄), and can be solid, dashed or dotted. Several arrows may join the same pair. Each arrow carries an enzyme or catalyst, cofactor pairs (ATP to ADP) and conditions: temperature (°C, K, °F), pressure (mmHg, kPa, Pa, atm, bar), pH, concentration (mM, mol/L, µM), absorbance with wavelength and time, with optional conversion to a second unit. Layouts: linear (with wrapping), cycle and branch; any species can be dragged. The LaTeX panel converts markup such as `\Delta G^{\circ\prime}`, `Ca^{2+}` or `\ce{2H2 + O2 -> 2H2O}` to Unicode text or rich text, and the same markup works in every label. Seven starting points: methane combustion, Haber process, hexokinase with structures, citric acid cycle, fates of pyruvate, opposing glycolysis and gluconeogenesis steps, and an absorbance assay.

## Contour plot

Lines and filled bands of equal value. Type or paste (x, y, value) points, or pick a built-in surface. The grid between points is filled by inverse distance weighting, with a smoothing slider. Level count or a fixed step, bold index lines, level labels along the lines, five colour ramps with a colour bar, and a switch to put y = 0 at the top for depth or time. Three starting points: sea-floor depth, temperature by depth and month (a thermocline), and a two-nutrient response.

## Belt transect and kite diagram

Quadrat counts along a belt transect, drawn as the belt with its quadrats and one kite per species. A kite is as wide as the count at each distance and pinches to its baseline where the count is 0. Species and quadrats are tables. The Results panel gives total and mean density per m² for each species, Shannon H′, Simpson 1 − D and Pielou J. Two starting points: three species along a transect and rocky shore zonation.

## Treemap

Nested rectangles whose area is proportional to each item's value, laid out by the squarified algorithm so tiles stay close to square. Groups are coloured blocks with a title and share of the total. Items are a table of name, group and value. Switches for sorting, titles, names, values or percent of total, a gap and a fill strength. The Results panel lists each group's total and share. Three starting points: dietary energy by food group, fisheries catch and reef benthic cover (sample values).

## Radar chart

Several variables on spokes from one centre, with one polygon per series. Axes and series are tables. All axes share a minimum and maximum, and any axis can set its own maximum so different units fit one web. Polygon or circular rings, fill strength, dots, values beside dots, ring values and a legend. The Results panel gives each polygon's area as a share of the full web. Three starting points: nutrient adequacy of two diets, reef health scores at three sites and species traits on separate scales (sample values).

## PRISMA 2020 flow diagram

Study selection for a systematic review, in the three PRISMA phases: identification, screening and included. Enter the counts from the search. Records screened, reports sought, reports assessed and reports included are worked out, so the figure always adds up, and the Check panel warns when a step goes below 0. Reasons for excluding reports are a table. An optional second column covers websites, organisations and citation searching. Two starting points with sample counts.

## Forest plot

Meta-analysis figure. Enter each study's effect and 95% interval. Ratios (odds, risk, hazard) use a log axis with the null at 1 and are pooled on the log scale. Differences use a linear axis with the null at 0. Fixed-effect (inverse variance) or random-effects (DerSimonian-Laird) pooling, a diamond for the pooled estimate, weights, Cochran Q, I², τ² and a test for the overall effect. Three starting points with sample values.

## Kaplan-Meier survival curve

Time-to-event curves, one per group, from a table with one row per subject (group, time, event or censored). Tick marks for censored subjects, 95% confidence bands (log-log), median survival lines, a number-at-risk table and the log-rank test for two or more groups. The 6-MP leukaemia trial (Freireich et al., 1963) is a starting point and reproduces the published medians (23 and 8 weeks) and log-rank chi-square of 16.8. Two simulated examples.

## CONSORT flow diagram

Participant flow through a randomised trial in the four CONSORT 2010 phases: enrollment, allocation, follow-up and analysis, for two to four arms. Enter the number assessed, the exclusions with reasons, and per arm the allocated, did-not-receive, lost, discontinued and excluded-from-analysis counts, each with optional reasons. Randomised, received and analysed are worked out, and the Check panel flags counts that do not add up. Two starting points with sample counts.

## ROC curve

Diagnostic accuracy for one or more markers. One row per subject: tick Case if they have the condition, then a value for each marker. Tick Low on a marker where lower values mean disease. The AUC uses the trapezoid rule, with a 95% CI from the Hanley and McNeil standard error and a test against 0.5. The best cutoff by Youden's index is marked and reported with its sensitivity and specificity. Three starting points (simulated): a biomarker, two screening tools and serum ferritin for iron deficiency.

## Bland-Altman plot

Agreement between two measurement methods. One row per participant with both values. The plot shows the difference (or percent difference) against the mean, with the mean difference and 95% limits of agreement, each with a confidence interval from Student's t. A trend line and its slope test show whether the bias changes with the size of the measurement. Three starting points (simulated): a food frequency questionnaire against a food record, two vitamin D assays and bioimpedance against DXA.

## Box plot

Distribution by group. Paste each group's values (one spreadsheet column works). The box is the first quartile, median and third quartile (R type 7). Whiskers reach the furthest value within 1.5 IQR, or the minimum and maximum. Outliers are open circles. Options for every data point, the mean, sample sizes, a grid and an axis from 0. Two groups get a Welch t-test or Mann-Whitney U test with a bracket. Three or more get one-way ANOVA or Kruskal-Wallis. These give one overall p value and do not adjust for multiple comparisons. Three starting points (simulated).

## Volcano plot

Effect size against significance for many features. Paste rows of name, log2 fold change and p value (commas, tabs or spaces; header rows are skipped). Set a fold-change cut and a p limit, and optionally use Benjamini-Hochberg adjusted p values. Up, down and not significant points are coloured and counted, threshold lines are optional, and the most significant points are labelled without overlap. The Results panel lists the top features with p and q values. Two starting points (simulated): gene expression and metabolomics.

## Bar chart with error bars

Grouped bars (or dots) by category and series. Type each cell's replicates and the mean and the error bar (SEM, SD or 95% CI from Student's t) are worked out, or switch to Mean, error and type the values from a paper. Replicates can be drawn as dots. In replicate mode each category gets an overall test across the series (Welch t-test or one-way ANOVA, or the rank versions) shown as stars with a bracket, with no adjustment for the number of categories. Three starting points (simulated, plus one with entered summary values).

## Clustered heatmap

A matrix as colours. Paste a table with column names on top and row names on the left. Scale as entered, by row z-score or log10(x + 1). Rows and columns are reordered by agglomerative clustering (average, complete or single linkage; 1 − correlation or Euclidean distance) and drawn with dendrograms. Five colour ramps with a fixed range if wanted, values in large cells, a colour bar and the clustered order in the Results panel. Limit of 6,000 cells. Three starting points (simulated): gene expression, a nutrient correlation matrix and reef cover.

## Venn diagram

Overlaps between two or three lists. Paste each set's items, one per line, and the count in every region is worked out, with the shared items listed in the Results panel. Case can be ignored. Two sets can be drawn to scale (circle and overlap areas follow the counts); three sets use equal circles. Counts or percent, item names in small regions and set sizes in the titles. Three starting points.

## Scatter plot with regression

Points with a least squares line. Paste x, y and an optional group on each row. The line, a 95% confidence band for the line and a 95% prediction band are optional, with the equation, r, R², p and n on the figure. With groups, fit one line to all points or one per group. The Results panel gives slope, intercept and r with 95% intervals (Student's t, Fisher z), the residual SD and Spearman rho. Three starting points (simulated).

## Enzyme kinetics

Initial rates against substrate concentration, one column per condition (for example without and with an inhibitor). The Michaelis-Menten curve is fitted by nonlinear least squares (Levenberg-Marquardt), giving Vmax and Km with standard errors and 95% intervals, R² and, with an enzyme concentration, kcat and kcat/Km. Switch the plot to Lineweaver-Burk, Eadie-Hofstee or Hanes-Woolf to see straight lines and tell competitive from non-competitive inhibition. The straight-line estimates are listed beside the fit for comparison. Three starting points (simulated).

## Sankey diagram

Flows between stages, drawn as bands whose width is the amount. Paste flows as source, target and value. Columns come from the longest path (no loops allowed), node order is arranged to reduce crossings, and the Check panel flags any middle node that does not pass on what it receives. Colour by source, by target or grey, justified or left alignment, optional unit and values in the labels. Three starting points: dietary energy partition, participant flow and carbon flow (illustrative values).

## Standard curve

A calibration curve from known standards, with unknown samples read back off it. Paste standards as concentration and signal (repeat a concentration for replicates) and unknowns as name and signal. Three models: straight line, semi-log (signal against log10 concentration, the usual qPCR fit, which also reports amplification efficiency) and a four-parameter logistic for the S-shaped ELISA curve (fitted by Levenberg-Marquardt, 5 or more standards). Unknowns are marked on the curve, with 95% intervals for the straight-line and semi-log models, and readings outside the standards or beyond the curve's asymptotes are flagged. Three starting points (simulated).

## Funnel plot

A check for small-study effects in a meta-analysis. Paste each study as name, estimate, lower and upper 95% limit. The plot shows effect against standard error with the pooled centre line and 95% (and optionally 99%) pseudo confidence limits, on a log scale for ratios. Egger's regression test reports the asymmetry intercept with its 95% interval and p value, and warns when there are fewer than 10 studies. Asymmetry can come from heterogeneity as well as bias, which the help text says. Three starting points (simulated).

## Pie and donut chart

Shares of a whole. One row per slice with a name, a value and a colour. A hole size turns the pie into a donut with the total in the centre. Labels can sit outside with leader lines pushed apart so they never overlap, show percent inside the slices, or go in a legend, with percent, values and a unit. Start angle and largest-first ordering. Three starting points: macronutrient energy, fatty acid composition and benthic cover (illustrative values).

## PCA plot

Principal component analysis of a table with samples down the side and variables across the top, plus an optional group column. Samples are points coloured by group, variables are arrows (a biplot), and each group can have a 95% confidence ellipse. Choose any two components for the axes, whose titles show the share of variance. Variables can be scaled to unit variance (a correlation matrix, for variables in different units) or left unscaled (for variables in one unit, such as percent cover). Eigenvalues come from the Jacobi method. The Results panel gives the variance explained and the loadings. Three starting points (simulated).

## Rarefaction and species accumulation

Species richness against sampling effort, from a table of counts with samples down the side and species across the top. Rarefaction by individuals gives the exact expected richness in a random subsample of n individuals (Hurlbert 1971), one curve per sample, and marks every sample rarefied to the smallest one for a fair comparison. Accumulation by samples adds whole samples in 300 random orders and shows the mean and 95% interval, with an optional Chao1 estimate of total richness. The Results panel gives, for each sample, individuals, species, expected richness at the smallest sample size, Chao1 and the Shannon index. Three starting points (simulated).

## Growth curve

Size at age (or time) fitted with a von Bertalanffy, Gompertz or logistic curve by Levenberg-Marquardt, with a curve for each group. The figure shows the points, the fitted curves, a 95% confidence band from the delta method, the asymptote L∞ and the parameters. The Results panel gives L∞, K and t0 (or the inflection age) with standard errors, R², the growth performance index for von Bertalanffy, and the AIC of all three models so they can be compared. Three starting points (simulated): reef fish length at age, males against females, and a bacterial culture.

## Gradient bar

The bar can be drawn as a thin line instead. In the Bar panel choose Line only: the line keeps the palette, ticks, items and end labels. The starting point "pH scale, line only" shows a red (acidic) to green (neutral, pH 7) to purple (basic) line from 0 to 14.

## Well plate labelling

6, 12, 24 and 96-well plates. Pick a group, then click wells on the sheet to paint them. Click a row letter or a column number to paint the whole row or column. Text inside wells comes from lines such as `A1:A8 | S1`. Four starting points: a 96-well ELISA layout and 6, 12 and 24-well plates.

## Gels and blots

SDS-PAGE gels and Western (protein), Eastern (modified protein), Southern (DNA) and Northern (RNA) blots. Lane 1 is the ladder, lane 2 the control, the rest are treatments, with at least two lanes. Cathode (−) is at the top and anode (+) at the bottom. Units are kDa, Da, kb or bp. Band height follows size on a log scale. Arrows point at named bands.

## Experimental workflow

Step-by-step method figures: numbered step cards with a pictogram, a short description and a time or condition, followed by the figures that explain the method. Ten starting points:

- **ELISA:** direct, indirect, sandwich and competitive, each with a well cross-section that shows the antibody layers and a 96-well plate map (standards, blank, samples).
- **Flow cytometry:** fluidics and optics, and a three-plot gating strategy with counted percentages.
- **LDH assay:** the coupled reaction scheme (LDH, NAD⁺/NADH, diaphorase, INT to formazan) and a plate map with the assay controls.
- **DNA isolation:** silica spin-column steps.
- **PCR:** one-cycle schematic, thermal profile and doubling plot from the temperatures, times and cycle number you enter.
- **Gel electrophoresis:** a gel image from band sizes in bp, with a ladder on a log scale.
- **Titration:** the curve for a strong or weak acid against a strong base, with the equivalence point and an indicator range.

Steps can be added, reordered and given any of 34 pictograms. Figures are switched on in the sidebar and printed under the steps.

## Icon library

80 BioRender icons in 7 groups (receptors, proteins, nucleic acids, small molecules, cytokines and immune cells, lab equipment, cells), reached in two places:

- **Home page:** the Icon library card sits beside Biological pathway. It has search, group filters and a PNG download for each icon.
- **Inside Biological pathway:** the Icon library button under step 4, Edit on the sheet, opens the same catalogue over the sheet. Click an icon to add it, or to replace the icon on the selected node.

**Add icon** and **Add group** appear on both pages. Add icon takes a PNG, JPEG, SVG, WebP or GIF, scales it to 256 px and files it under a group. Add group creates a new group.

The home page library also edits what is there:

- **Rename group** and **Delete group** work on every group. Deleting asks whether to move the group's icons to another group or delete them with it.
- **✎ on a tile** opens Edit icon: rename the icon, move it to another group, or replace its image. **×** deletes it.
- Changes to the 80 built-in icons are stored as overrides, so the PNG files stay as shipped. **Built-in changes** lists deleted groups and icons with a Restore button, and Restore all built-ins undoes every change. Icons and groups you added stay.

**Edit image** (inside Edit icon) opens the icon editor, 12b, on that icon:

- **Remove colour:** click a colour to make it transparent. Tolerance takes near colours too, and Only the area touching the click keeps islands of the same colour inside an outline. Remove background from corners fills in from all four corners.
- **Eraser** and **Lasso erase** remove parts by brush or by a loop.
- **Crop** keeps a dragged rectangle, and Trim transparent margins crops to the visible part.
- Undo, Redo (also Ctrl+Z and Ctrl+Shift+Z), Reset to start and Zoom.
- **Save** replaces the icon; **Save as new icon** keeps the original and files the copy in a group. A built-in icon file is never changed.
- Browsers block reading pixels from a page opened as a local file, so built-in icons need the workspace served from a web address such as GitHub Pages. Open an image file works everywhere.

Your icons, groups and changes are stored in this browser. The Biological pathway editor shows your added icons and groups; it does not yet show renames, moves or deletions of built-in icons.

## Biological pathway

The sidebar follows the order of work: Template (seven starting points and a Blank Template), 1 Describe the pathway, 2 Add flow and labels, 3 Generate the diagram, 4 Edit on the sheet (with the Icon library), 5 Style the figure, 6 Export. Styling offers 15 typefaces and 12 text colours plus a custom colour. Select a node to give its text its own typeface and colour. Loading a template keeps your typeface and text colour.

## Histological image

Annotate your own micrographs, or start from the artery example. Calibrate once with the image width, then every length, area and scale bar uses real units.

- **Graphics:** text, line, arrow, rectangle, circle, caliper, leader label and scale bar, with a list to show, lock, name and reorder them.
- **Contour:** a smooth curve around a structure, with area and perimeter in calibrated units.
- **Profile line:** draw a line across the image and a plot shows brightness, red, green or blue along it, with smoothing and the mean. The plot can be dragged and resized.
- **Grid:** lines, crosses or dots at a spacing you set in real units, with an optional printed spacing.
- **Crop and rotate:** 90° turns, flips, straighten and crop, with presets for 1:1, 4:3, 3:2 and 16:9 crops and 2×, 4× and 8× zoom. Turning keeps the framed region. The calibration follows.
- **Stain and colour:** brightness, contrast, gamma, saturation, hue and red, green, blue balance, with an H&E preset.
- **Panels:** up to 6 micrographs on one sheet, each with its own calibration, lettered A, B, C.
