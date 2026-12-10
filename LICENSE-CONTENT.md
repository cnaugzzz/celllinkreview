# Content licence for this website

## Site text, design and code

Copyright © 2026 Colin Naugle. All rights reserved.

The text, visual design, layout, diagrams, stylesheets and scripts of this website may be viewed
in a browser as published. They may not be copied, modified or redistributed without written
permission, except as the law allows (for example, short quotation with attribution).

"Cell Link Review" is evaluation software. It is not distributed on this website or in this
repository, and nothing here grants a licence to it.

## Media derived from the BacLCT dataset (CC BY 4.0)

The following files are adapted from an openly licensed dataset and are made available under the
Creative Commons Attribution 4.0 International licence (CC BY 4.0,
<https://creativecommons.org/licenses/by/4.0/>):

- `assets/img/frames-atlas.webp`
- `assets/img/strip-63-67.webp`
- `assets/img/review-card-item1.webp`
- `assets/img/walkthrough-poster.webp`
- `assets/img/og-image.png` (the microscopy frames within it)
- `assets/video/cell-link-review-rc2-walkthrough.mp4` (the microscopy footage within it)
- `assets/data/demo.json` (cell outlines and positions computed from the dataset's segmentation)

**Attribution.** Adapted from Moritz Kunzmann, M. Carolina Elizondo-Cantú, Ilka B. Bischofs, and
Karl Rohr (2026), "Data for: Bacteria Tracking and Life Cycle State Classification using Graph
Neural Networks and Pretrained Vision Transformers" (Version 1.0), Zenodo,
<https://doi.org/10.5281/zenodo.21805068>, licensed under CC BY 4.0. Associated paper:
<https://doi.org/10.1016/j.media.2026.104275>.

**Changes made.** Sequence 07 of the *B. subtilis* bright-field set. The raw images and the
published Omnipose segmentations were stacked into calibrated TIFF files (pixel size 0.065 µm,
frame interval 4 min), with mask labels numbered again in every frame. For this website the frames
were contrast-stretched to 8 bit, cropped or tiled, enlarged in places and compressed; cell
outlines, rings, track numbers and links were drawn over them; the recording adds zooms and
captions. No reference annotation was used.

The dataset's authors are not affiliated with Cell Link Review and have not endorsed it or this
use of their data.

## Fonts

The fonts in `assets/fonts/` are distributed under the SIL Open Font License, Version 1.1; the
licence texts and copyright notices are in `assets/fonts/OFL-IBM-Plex-Sans.txt`,
`assets/fonts/OFL-IBM-Plex-Mono.txt` and `assets/fonts/OFL-Instrument-Serif.txt`.

- IBM Plex Sans: Copyright 2019 IBM Corp. IBM Plex Mono: Copyright 2017 IBM Corp.
- Instrument Serif: Copyright 2022 The Instrument Serif Project Authors
  (<https://github.com/Instrument/instrument-serif>).

## Third-party names

Fiji, TrackMate and Trackastra are independent projects of their respective authors. They are
named on this site to describe compatibility and are not affiliated with Cell Link Review.
