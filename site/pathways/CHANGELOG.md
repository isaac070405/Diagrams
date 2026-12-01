# Changelog

## Unreleased

### Added
- Nutrient fate page (`nutrient-fate/`), moved here from the Cell Atlas: an interactive villus map, enterocyte views for carbohydrates, lipids, amino acids, vitamins and minerals, gut hormone signalling, and the downstream fate of each nutrient on a body model with 10 organs. It carries 104 references checked on PubMed. The Digestion menu lists it, `?diagram=nutrient-fate` opens it, and the 21 parts of the small intestine diagram link to the matching view with new `page:` link keys.
- First release, in `site/pathways/` of the Diagrams repository, next to the figure editor (which is the Human Biology "Diagram Workspace"). The seven diagrams built inside Cell Atlas (electron transport chain, respiration, electron flow centre by centre, protein synthesis, apoptosis, adrenergic signalling, small intestine absorption) moved here with their sources, and structure links open the Cell Atlas.
- Photosynthesis: the light reactions, C3 plants with the Calvin cycle and photorespiration, and C4 plants with the mesophyll and bundle sheath CO₂ pump (`photosynthesis-light`, `calvin-c3`, `c4-pathway`).
- Chemosynthesis: hydrogen sulfide oxidation by sulfur bacteria and vent symbionts, and methane oxidation by methanotrophs (`chemo-sulfide`, `chemo-methane`).
- A diagram menu grouped by topic, and `scripts/check-data.mjs`.
