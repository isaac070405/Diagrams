# Changelog

## Unreleased

### Added
- Nutrient fate page (`nutrient-fate/`) replaces the Digestion diagram `nutrient-absorption`: a villus map that zooms into the microvilli, enterocyte views per nutrient pair with a different shape per nutrient, gut hormone signalling and a body model, in its own palette and type. The Digestion menu links to it and `?diagram=nutrient-absorption` redirects to it.
- First release, in `site/pathways/` of the Diagrams repository, next to the figure editor (which is the Human Biology "Diagram Workspace"). The seven diagrams built inside Cell Atlas (electron transport chain, respiration, electron flow centre by centre, protein synthesis, apoptosis, adrenergic signalling, small intestine absorption) moved here with their sources, and structure links open the Cell Atlas.
- Photosynthesis: the light reactions, C3 plants with the Calvin cycle and photorespiration, and C4 plants with the mesophyll and bundle sheath CO₂ pump (`photosynthesis-light`, `calvin-c3`, `c4-pathway`).
- Chemosynthesis: hydrogen sulfide oxidation by sulfur bacteria and vent symbionts, and methane oxidation by methanotrophs (`chemo-sulfide`, `chemo-methane`).
- A diagram menu grouped by topic, and `scripts/check-data.mjs`.
