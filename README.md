# Cell Link Review: product website

This repository holds the public website for **Cell Link Review**, software for proofreading
automatic cell-tracking results. Review lower-scoring tracking links first, record your
corrections, and reopen the corrected tracks in Fiji/TrackMate. It runs on the researcher's own
computer.

**Website:** <https://cnaugzzz.github.io/celllinkreview/>

## On the site

- a workflow check for labs and a description of developer support during evaluation
- a [printable example](https://cnaugzzz.github.io/celllinkreview/example.html) using the public demo measurements
- an overview of the product and of how tracking errors can affect lineage measurements
- an interactive demonstration on real, openly licensed footage (BacLCT sequence 07,
  *Bacillus subtilis*, CC BY 4.0)
- a recorded walkthrough of version 0.1.0-rc2 on a demonstration computer
- what has been tested, the known limitations, and references
- a form that prepares an email request locally. The visitor sends it from their own mail app.

Cell Link Review is evaluation software and a research prototype (0.1.0-rc3). **It is not
distributed in this repository or on the website.** To evaluate it, use the request form on the
site or write to <cnaugle04@gmail.com>.

## Local preview

The demo loads its data with `fetch`, so opening `index.html` directly from disk (`file://`) does
not work. Serve the folder over HTTP from the repository root instead:

```
python -m http.server 8000
```

then open <http://localhost:8000/>.

## Licence

Site text and design © 2026 Colin Naugle, all rights reserved. Images and video derived from the
BacLCT dataset are available under CC BY 4.0 with the attribution given in
[LICENSE-CONTENT.md](LICENSE-CONTENT.md), which also lists the licences of the fonts used.
