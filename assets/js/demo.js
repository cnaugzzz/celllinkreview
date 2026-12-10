/* Cell Link Review website: interactive demonstration.
   A purpose-built illustration for this site. It replays frames, outlines, track numbers and
   measurements that were computed beforehand (assets/data/demo.json). Nothing is tracked or
   ranked here, nothing is uploaded and no file is written. This is not the product's code. */
(function () {
  "use strict";
  var doc = document;
  var app = doc.getElementById("demo-app"); if (!app) return;
  var canvas = doc.getElementById("demo-canvas"), ctx = canvas.getContext("2d");
  var msg = doc.getElementById("canvas-msg"), body = doc.getElementById("panel-body");
  var scrub = doc.getElementById("scrub"), bPlay = doc.getElementById("b-play"), bPrev = doc.getElementById("b-prev"), bNext = doc.getElementById("b-next"), bJump = doc.getElementById("b-jump");
  var bReset = doc.getElementById("b-reset"), vFrame = doc.getElementById("v-frame"), vTime = doc.getElementById("v-time"), vState = doc.getElementById("v-state"), vDesc = doc.getElementById("v-desc");
  var tOut = doc.getElementById("t-outlines"), tTrail = doc.getElementById("t-trails"), scrubFlag = doc.getElementById("scrub-flag");
  var tl = doc.getElementById("tl-svg"), mbody = doc.getElementById("mtable-body"), stepper = doc.getElementById("stepper");
  var SVGNS = "http://www.w3.org/2000/svg";

  var C = { flag: "#f6b443", bad: "#f0683f", sky: "#6cc0f0", pink: "#e58fc0", grey: "#d9dedb", mint: "#8debcb" };
  var OTHERS = ["#74d1a4", "#b3a4ee", "#5fc7cf", "#e0967f", "#b8d66a", "#9db7d5", "#c7b08a", "#cfa3e6"];
  var FOCUS = 3;

  var D = null, atlas = null, cent = {};            // cent[k][t] = [x, y]
  var S = { t: 45, playing: false, state: 0, view: 0, step: 1, card: 1, decision: null, fix: null, loaded: false };
  var raf = 0, lastTick = 0, FRAME_MS = 115;

  function h(tag, attrs, kids) {
    var e = doc.createElement(tag), k;
    if (attrs) for (k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) {
      if (k === "text") e.textContent = attrs[k]; else if (k === "html") e.innerHTML = attrs[k];
      else if (k === "on") { for (var ev in attrs.on) e.addEventListener(ev, attrs.on[ev]); }
      else if (attrs[k] === true) e.setAttribute(k, ""); else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? doc.createTextNode(c) : c); });
    return e;
  }
  function s(name, attrs, text) {
    var e = doc.createElementNS(SVGNS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  /* ---- how the track under review is shown in each state (the corrected track numbers are those of the walkthrough's corrected result) ---- */
  function piece(t, state) {
    if (state === 0) return { id: "3", color: C.flag };
    if (state === 1) return t <= 65 ? { id: "3", color: C.flag } : { id: "new", color: C.pink };
    return t <= 64 ? { id: "75", color: C.sky } : (t === 65 ? { id: "76", color: C.grey } : { id: "77", color: C.pink });
  }
  function linkCut(tPrev, state) {            // is the link tPrev -> tPrev+1 of the focus track removed?
    return (tPrev === 65 && state >= 1) || (tPrev === 64 && state >= 2);
  }
  function colorOf(k) { return OTHERS[k % OTHERS.length]; }

  /* ---- drawing ---- */
  // The field of view is drawn with a plain dark margin (PAD image pixels) around it, so a ring on a cell at the
  // field edge stays whole. The margin holds no image data; the field edge is outlined.
  var PAD = 14;
  function sizeCanvas() {
    var w = canvas.clientWidth || 720, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.round(w * dpr), ch = Math.round(cw * (D.height + 2 * PAD) / (D.width + 2 * PAD));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  }
  function draw() {
    if (!S.loaded) return;
    sizeCanvas();
    var T0 = D.window[0], i = S.t - T0, sc = canvas.width / (D.width + 2 * PAD), st = S.view;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#151a18"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(sc, 0, 0, sc, PAD * sc, PAD * sc);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(atlas, (i % D.atlas_cols) * D.width, Math.floor(i / D.atlas_cols) * D.height, D.width, D.height, 0, 0, D.width, D.height);
    var dets = D.frames[i], px = (D.width + 2 * PAD) / (canvas.clientWidth || 720);   // one CSS pixel, in image pixels
    ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = px; ctx.strokeRect(-px / 2, -px / 2, D.width + px, D.height + px);
    ctx.lineJoin = "round"; ctx.lineCap = "round";

    if (tTrail.checked) {
      // other tracks: short thin trails
      dets.forEach(function (d) {
        if (d.k === FOCUS) return;
        var c = cent[d.k]; ctx.beginPath(); var started = false;
        for (var u = Math.max(T0, S.t - 10); u <= S.t; u++) { if (!c[u]) { started = false; continue; } if (!started) { ctx.moveTo(c[u][0], c[u][1]); started = true; } else ctx.lineTo(c[u][0], c[u][1]); }
        ctx.strokeStyle = colorOf(d.k); ctx.globalAlpha = 0.5; ctx.lineWidth = Math.max(1, 1.2 * px); ctx.stroke(); ctx.globalAlpha = 1;
      });
      // focus track: trail within the current piece only
      var cf = cent[FOCUS], me = piece(S.t, st);
      ctx.beginPath(); var on = false;
      for (var v = Math.max(T0, S.t - 16); v <= S.t; v++) {
        if (piece(v, st).id !== me.id) { on = false; continue; }
        if (!on) { ctx.moveTo(cf[v][0], cf[v][1]); on = true; } else ctx.lineTo(cf[v][0], cf[v][1]);
      }
      ctx.strokeStyle = me.color; ctx.globalAlpha = 0.9; ctx.lineWidth = Math.max(1.5, 2 * px); ctx.stroke(); ctx.globalAlpha = 1;
    }

    if (tOut.checked) {
      dets.forEach(function (d) {
        var p = d.p; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
        for (var j = 2; j < p.length; j += 2) ctx.lineTo(p[j], p[j + 1]);
        ctx.closePath();
        if (d.k === FOCUS) { ctx.strokeStyle = piece(S.t, st).color; ctx.lineWidth = Math.max(1.5, 2 * px); }
        else { ctx.strokeStyle = colorOf(d.k); ctx.lineWidth = Math.max(1, 1.3 * px); ctx.globalAlpha = 0.85; }
        ctx.stroke(); ctx.globalAlpha = 1;
      });
    }

    // the track under review: ring, label, and the incoming link if it is one of the two long ones and still present
    var cur = cent[FOCUS][S.t], pc = piece(S.t, st);
    if (cur) {
      var ghosts = [];
      [[64, 65], [65, 66]].forEach(function (lk) {
        if (linkCut(lk[0], st) || (S.t !== lk[0] && S.t !== lk[1])) return;
        var other = S.t === lk[0] ? lk[1] : lk[0], o = cent[FOCUS][other]; if (!o) return;
        var reviewing = S.step === 2 && ((S.card === 1 && lk[0] === 65) || (S.card === 2 && lk[0] === 64));
        var dx = o[0] - cur[0], dy = o[1] - cur[1], L = Math.sqrt(dx * dx + dy * dy);
        ctx.setLineDash([4, 3.5]); ctx.strokeStyle = C.bad; ctx.globalAlpha = reviewing || S.step !== 2 ? 1 : 0.55; ctx.lineWidth = Math.max(1.5, (reviewing ? 2.4 : 1.8) * px);
        ctx.beginPath(); ctx.moveTo(cur[0] + dx / L * 15, cur[1] + dy / L * 15); ctx.lineTo(o[0] - dx / L * 13, o[1] - dy / L * 13); ctx.stroke();
        ctx.beginPath(); ctx.arc(o[0], o[1], 13, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        ghosts.push(o);
        label("frame " + other, o[0] + dx / L * 26, o[1] + dy / L * 23, C.bad, px);   // on the far side of the ghost ring, away from the current position
      });
      // dark halo under the ring so it stays distinct from neighbouring outlines (the pale ring of track 76 especially)
      var ringW = Math.max(2, 2.6 * px);
      ctx.strokeStyle = "rgba(11,15,14,.92)"; ctx.lineWidth = ringW + Math.max(3.4, 3 * px);
      ctx.beginPath(); ctx.arc(cur[0], cur[1], 15, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = pc.color; ctx.lineWidth = ringW;
      ctx.beginPath(); ctx.arc(cur[0], cur[1], 15, 0, Math.PI * 2); ctx.stroke();
      var spot = [[0, 27], [0, -27], [44, 0], [-44, 0]].map(function (o) {
        var x = cur[0] + o[0], y = cur[1] + o[1], best = 1e9;
        if (x < 26 - PAD || x > D.width + PAD - 26 || y < 9 - PAD || y > D.height + PAD - 9) return [-1, x, y];
        dets.forEach(function (d) { if (d.k !== FOCUS) best = Math.min(best, Math.abs(d.c[0] - x) / 2.2 + Math.abs(d.c[1] - y)); });
        ghosts.forEach(function (g) { best = Math.min(best, Math.abs(g[0] - x) / 2.2 + Math.abs(g[1] - y) - 6); });
        return [best, x, y];
      }).sort(function (a, b) { return b[0] - a[0]; })[0];
      label(pc.id === "new" ? "new track" : "track " + pc.id, spot[1], spot[2], pc.color, px);
    }
  }
  function label(text, x, y, color, px) {
    var fs = Math.min(13, 11.5 * px);
    ctx.font = "500 " + fs + "px 'IBM Plex Mono', ui-monospace, monospace";
    var w = ctx.measureText(text).width + fs * 0.9, hh = fs * 1.5;
    var lx = Math.min(Math.max(x - w / 2, 2 - PAD), D.width + PAD - w - 2), ly = Math.min(Math.max(y - hh / 2, 2 - PAD), D.height + PAD - hh - 2);
    ctx.fillStyle = "rgba(11,15,14,.82)"; roundRect(lx, ly, w, hh, fs * 0.35); ctx.fill();
    ctx.fillStyle = color; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillText(text, lx + w / 2, ly + hh / 2 + fs * 0.05);
  }
  function roundRect(x, y, w, hh, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ---- transport ---- */
  function seek(t, quiet) {
    var a = D.window[0], b = D.window[1];
    S.t = Math.min(b, Math.max(a, t));
    scrub.value = S.t; scrub.setAttribute("aria-valuetext", "frame " + S.t + ", " + (S.t * D.dt_min) + " minutes");
    vFrame.textContent = "frame " + S.t; vTime.textContent = (S.t * D.dt_min) + " min";
    draw(); playhead();
    if (!quiet) describe();
  }
  function describe() {
    var pc = piece(S.t, S.view), where = S.t <= 64 ? "on a cell near the top left of the field" : (S.t === 65 ? "on a different detection, about 39 pixels from where it was in frame 64" : "on a cell at the left edge of the field");
    vDesc.textContent = "Frame " + S.t + " of the movie. " + (pc.id === "new" ? "The new track" : "Track " + pc.id) + " is ringed, " + where + ".";
  }
  function tick(ts) {
    if (!S.playing) return;
    if (ts - lastTick >= FRAME_MS) { lastTick = ts; seek(S.t >= D.window[1] ? D.window[0] : S.t + 1, true); }
    raf = window.requestAnimationFrame(tick);
  }
  function setPlaying(p) {
    S.playing = p; bPlay.setAttribute("data-playing", String(p)); bPlay.setAttribute("aria-label", p ? "Pause" : "Play");
    window.cancelAnimationFrame(raf);
    if (p) { lastTick = 0; raf = window.requestAnimationFrame(tick); } else describe();
  }

  /* ---- timeline ---- */
  var tlPlay = null, TLW = 720, TLG = 104;
  function X(f) { return TLG + f / (D.n_frames_movie - 1) * (TLW - TLG - 12); }
  function timeline() {
    while (tl.lastChild && tl.lastChild.nodeName !== "title") tl.removeChild(tl.lastChild);
    var cw = tl.clientWidth || 720, narrow = cw < 520;
    // narrow screens: one SVG unit = one CSS pixel, so the 12 px labels stay legible
    TLW = narrow ? Math.max(300, Math.round(cw)) : 720; TLG = narrow ? 92 : 104;
    var rows = D.timeline.rows, st = S.view, last = D.n_frames_movie - 1;
    var focus = rows.filter(function (r) { return r.k === FOCUS; })[0], others = rows.filter(function (r) { return r.k !== FOCUS; });
    var fy = 40, noteY = narrow ? fy + 22 : fy - 13, gy = narrow ? fy + 50 : fy + 34, y0 = gy + 20, dy = 24, ay = y0 + (others.length - 1) * dy + 22, H = ay + 26;
    tl.setAttribute("viewBox", "0 0 " + TLW + " " + H);
    tl.classList.toggle("narrow", narrow);
    tl.appendChild(s("rect", { x: X(D.window[0]), y: 4, width: X(D.window[1]) - X(D.window[0]), height: ay - 10, rx: 4, "class": "tl-win" }));
    // the playhead is drawn only across the bar rows, so it never strikes through a label
    tlPlay = s("path", { d: "M0 " + (fy - 12) + "V" + (fy + 12) + "M0 " + (y0 - 12) + "V" + (ay - 6), "class": "tl-play" }); tl.appendChild(tlPlay);
    // the edited track, labelled as one original track and its segments
    tl.appendChild(s("text", { x: 0, y: 16, "class": "tl-group" }, st === 2 ? "Original track 3 → segments 75, 76, 77" : (st === 1 ? "Original track 3 → track 3 + a new track" : "Track 3 as tracked")));
    if (focus) {
      var segs = st === 0 ? [[0, last, C.flag]] : st === 1 ? [[0, 65, C.flag], [66, last, C.pink]] : [[0, 64, C.sky], [65, 65, C.grey], [66, last, C.pink]];
      tl.appendChild(s("text", { x: 0, y: fy + 4, "class": "tl-row-label" }, st === 2 ? "75 · 76 · 77" : (st === 1 ? "3 · new" : "track 3")));
      segs.forEach(function (g) {
        var gap = narrow ? 7 : 9, x1 = X(g[0]) + (g[0] > 0 && st > 0 ? gap : 0), x2 = X(g[1]) - (g[1] < last && st > 0 ? gap : 0);
        if (g[0] === g[1]) tl.appendChild(s("circle", { cx: X(g[0]), cy: fy, r: 5.5, fill: g[2], stroke: "#111715", "stroke-width": 2 }));
        else tl.appendChild(s("path", { d: "M" + x1 + " " + fy + "H" + x2, stroke: g[2], "class": "tl-bar" }));
      });
      var note = narrow
        ? (st === 0 ? "flagged link at frame 65" : st === 1 ? "link 65 → 66 removed" : "ends 64 · single 65 · starts 66")
        : (st === 0 ? "one track, 756 min; flagged link at frame 65" : st === 1 ? "link 65 → 66 removed; the link 64 → 65 is still there" : "ends at frame 64 · single detection · starts at frame 66");
      var nt = s("text", { x: narrow ? TLG : X(65) + 12, y: noteY, "class": "tl-note" }, note); nt.style.fill = st === 2 ? C.mint : "#ff8a66"; tl.appendChild(nt);
    }
    // context rows: neighbouring tracks that are the same before and after the correction
    tl.appendChild(s("path", { d: "M0 " + (gy - 14) + "H" + (TLW - 12), "class": "tl-axis" }));
    tl.appendChild(s("text", { x: 0, y: gy, "class": "tl-group" }, narrow ? "Unchanged neighbouring tracks" : "Unchanged neighbouring tracks (identical before and after)"));
    others.forEach(function (r, i) {
      var y = y0 + i * dy;
      tl.appendChild(s("text", { x: 0, y: y + 4 }, "track " + r.k));
      tl.appendChild(s("path", { d: "M" + X(r.start) + " " + y + "H" + X(r.end), stroke: colorOf(r.k), "class": "tl-bar", opacity: 0.6 }));
      if (r.end < last) tl.appendChild(s("text", { x: X(r.end) + 12, y: y + 4, "class": "tl-note" }, narrow ? "ends " + r.end + ", unchanged" : "ends at frame " + r.end + " in both versions"));
    });
    tl.appendChild(s("path", { d: "M" + X(0) + " " + ay + "H" + X(last), "class": "tl-axis" }));
    [0, 50, 100, 150, last].forEach(function (f) {
      tl.appendChild(s("path", { d: "M" + X(f) + " " + ay + "v4", "class": "tl-axis" }));
      tl.appendChild(s("text", { x: X(f), y: ay + 18, "text-anchor": f === last ? "end" : "middle" }, String(f)));
    });
    tl.appendChild(s("text", { x: 0, y: ay + 18 }, "frame"));
    playhead();
  }
  function playhead() { if (tlPlay) tlPlay.setAttribute("transform", "translate(" + X(S.t) + " 0)"); }

  /* ---- measurements table ---- */
  function measurements(flash) {
    var st = S.view, rows;
    if (st === 0) rows = [["3", C.flag, D.stats.as_tracked["3"]]];
    else if (st === 1) rows = [["3", C.flag, D.stats.after_first_unlink["3"]], ["new", C.pink, D.stats.after_first_unlink["77"]]];
    else rows = [["75", C.sky, D.stats.corrected["75"]], ["76", C.grey, D.stats.corrected["76"]], ["77", C.pink, D.stats.corrected["77"]]];
    mbody.textContent = "";
    rows.forEach(function (r) {
      var m = r[2], one = m.n_frames === 1, sw = h("span", { "class": "sw" }); sw.style.background = r[1];
      var big = m.max_step_um != null && m.max_step_um > 1;
      var tr = h("tr", { "class": flash ? "fresh" : null }, [
        h("td", { "data-label": "Track" }, [sw, r[0] === "new" ? "new track" : "track " + r[0]]),
        h("td", { "data-label": "Frames", text: one ? String(m.frames[0]) + " (1)" : m.frames[0] + "–" + m.frames[1] + " (" + m.n_frames + ")" }),
        h("td", { "data-label": "Observed for", text: one ? "one frame" : m.duration_min + " min" }),
        h("td", { "data-label": "Path length", text: one ? "–" : m.path_um.toFixed(2) + " µm" }),
        h("td", { "data-label": "Largest step", "class": one ? null : (big ? "warn" : (st > 0 ? "good" : null)), text: one ? "–" : m.max_step_um.toFixed(2) + " µm" }),
        h("td", { "data-label": "Net displacement", text: one ? "–" : m.net_um.toFixed(2) + " µm" })
      ]);
      mbody.appendChild(tr);
    });
  }

  /* ---- state changes ---- */
  function setView(v, flash) {
    S.view = v; app.setAttribute("data-state", String(v));
    vState.textContent = v === 0 ? "As tracked" : (v === 1 ? "1 link removed" : "Corrected");
    if (S.loaded) { draw(); timeline(); measurements(flash); }
  }
  function setStep(n) {
    S.step = n;
    Array.prototype.forEach.call(stepper.children, function (li) {
      var k = Number(li.getAttribute("data-step"));
      li.classList.toggle("done", k < n);
      if (k === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    bReset.hidden = n === 1;
  }
  // Phones and narrow windows: the review panel sits under the frames. After a step that changes the movie,
  // bring the frames back into view so the change and the next control are on the same screen.
  var narrowMq = window.matchMedia ? window.matchMedia("(max-width: 1080px)") : null;
  var reduceMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function bringViewer() {
    var r = app.querySelector(".viewer").getBoundingClientRect(), c = canvas.getBoundingClientRect(), hdr = doc.getElementById("site-header");
    var top = hdr ? hdr.getBoundingClientRect().bottom : 0;
    if (narrowMq && narrowMq.matches) { if (r.top >= top - 1 && r.top <= top + 40) return; }
    else if (c.top >= top - 1 && c.bottom <= window.innerHeight + 1) return;   // wide screens: only if the frames are out of view
    window.scrollTo({ top: window.scrollY + r.top - top - 8, behavior: reduceMq && reduceMq.matches ? "auto" : "smooth" });
  }
  function focusHeading() { var hd = body.querySelector("h3"); if (hd) { hd.setAttribute("tabindex", "-1"); hd.focus({ preventScroll: true }); } }

  /* ---- review-card strip (three tiles cut from the five-frame strip image) ---- */
  function cardStrip(first, linkFrom) {       // first: index of the first tile (0 => frames 63..65, 1 => 64..66)
    var P = D.strip.track3.map(function (p, i) { return [p[0] * D.strip.scale + i * 324, p[1] * D.strip.scale]; });
    var svg = s("svg", { viewBox: (first * 324) + " 0 972 324", role: "img", "aria-label": "Frames " + D.strip.frames[first] + " to " + D.strip.frames[first + 2] + ". Track 3 is ringed in each frame; the link under review is the dashed line." });
    var img = s("image", { href: "assets/img/strip-63-67.webp", x: 0, y: 0, width: 1620, height: 324 });
    svg.appendChild(img);
    var defs = s("defs", {}); svg.appendChild(defs);
    for (var i = first; i < first + 3; i++) {
      var id = "cs" + first + "-" + i, cp = s("clipPath", { id: id }); cp.appendChild(s("rect", { x: i * 324, y: 0, width: 324, height: 324 })); defs.appendChild(cp);
      if (i > first) svg.appendChild(s("path", { d: "M" + (i * 324) + " 0V324", "class": "cs-sep" }));
      var fr = D.strip.frames[i], inLink = fr === linkFrom || fr === linkFrom + 1;
      svg.appendChild(s("circle", { cx: P[i][0], cy: P[i][1], r: 36, "class": "cs-ring" + (inLink ? "" : " other"), "clip-path": "url(#" + id + ")" }));
      svg.appendChild(s("text", { x: i * 324 + 16, y: 44 }, "frame " + fr));
      if (fr >= 66) {        // the cell sits at the field edge here, so its ring is cut by the frame: point to it from inside
        var tx = P[i][0] + 29, ty = P[i][1] + 29, ad = "M" + (tx + 25) + " " + (ty + 25) + " " + tx + " " + ty + "M" + tx + " " + ty + "h12M" + tx + " " + ty + "v12";
        svg.appendChild(s("path", { d: ad, "class": "cs-ea-under" })); svg.appendChild(s("path", { d: ad, "class": "cs-ea" }));
      }
    }
    var a = P[linkFrom - 63], b = P[linkFrom - 62], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy);
    svg.appendChild(s("path", { d: "M" + (a[0] + dx / L * 38) + " " + (a[1] + dy / L * 38) + "L" + (b[0] - dx / L * 38) + " " + (b[1] - dy / L * 38), "class": "cs-link" }));
    return h("div", { "class": "card-strip" }, [svg]);
  }

  /* ---- panel steps ---- */
  function render() {
    body.textContent = "";
    if (S.step === 1) stepOpen(); else if (S.step === 2) stepDecide(); else if (S.step === 3) stepCompare(); else stepExport();
  }
  function stepOpen() {
    var f = D ? D.flag : { rank: 1, of: 5202, score: 0.089, link: [65, 66] };
    body.appendChild(h("h3", { text: "Open the first review item." }));
    body.appendChild(h("p", { html: "Press play and follow the amber ring: that is <b>track 3</b>. Then open the item at the top of the review order and judge it yourself." }));
    body.appendChild(h("div", { "class": "qcard" }, [
      h("div", { "class": "qcard-top" }, [h("span", { text: "Review order · rank " + f.rank }), h("span", { "class": "of", text: "of " + fmt(f.of) })]),
      h("dl", null, [
        h("dt", { text: "Link" }), h("dd", { text: "frame " + f.link[0] + " → " + f.link[1] }),
        h("dt", { text: "Track" }), h("dd", { text: "3" }),
        h("dt", { text: "Tracker association score" }), h("dd", { "class": "hot", text: f.score.toFixed(3) }),
        h("dt", { text: "Order" }), h("dd", { text: "lowest score first" }),
        h("dd", { "class": "qnote", text: "The " + fmt(f.of) + " ranked link/division items represent 5,220 individual links: 18 division items group two links each." })
      ])
    ]));
    body.appendChild(h("button", { type: "button", "class": "pbtn", id: "open-card", disabled: !S.loaded, text: "Open the review card", on: { click: function () {
      setPlaying(false); S.card = 1; S.decision = null; S.fix = null; setStep(2); seek(65); render(); focusHeading(); bringViewer();
    } } }));
    body.appendChild(h("p", { "class": "note", text: "The order says where to look first. It is not a probability that a link is wrong." }));
    // narrow screens: the button goes straight under the frames' instructions, the item details follow it
    if (narrowMq && narrowMq.matches) body.insertBefore(body.querySelector("#open-card"), body.querySelector(".qcard"));
  }
  function stepDecide() {
    var first = S.card === 1, info = first ? D.flag : D.second, a = info.link[0], b = info.link[1];
    body.appendChild(h("h3", { text: first ? "Is this link right?" : "One more link on the same track." }));
    if (!first) body.appendChild(h("p", { html: "The link from frame 65 to 66 is gone, and the cell at the left edge now starts its own track. Now look one frame earlier. This link was <b>rank " + info.rank + "</b> in the review order." }));
    body.appendChild(cardStrip(first ? 1 : 0, a));
    body.appendChild(h("p", { html: "Across the link from frame " + a + " to " + b + ", track 3's centroid moves <b>" + info.jump_px.toFixed(1) + " px</b>. Over the same two frames, the median distance from a detection to the nearest one in the next frame was <b>" + info.field_median_px.toFixed(2) + " px</b>." }));
    var grp = h("div", { "class": "decide", role: "group", "aria-label": "Your decision for this link" });
    [["correct", "Correct"], ["wrong", "Wrong"], ["unsure", "Unsure"]].forEach(function (d) {
      grp.appendChild(h("button", { type: "button", "class": "dbtn " + d[0], "aria-pressed": String(S.decision === d[0]), text: d[1], on: { click: function () { S.decision = d[0]; S.fix = d[0] === "wrong" && !first ? "unlink" : null; render(); var el = body.querySelector(".dbtn[aria-pressed=true]"); if (el) el.focus({ preventScroll: true }); } } }));
    });
    body.appendChild(grp);
    var live = h("div", { "aria-live": "polite", "class": "decide-out" }); live.style.display = "grid"; live.style.gap = "14px"; body.appendChild(live);
    if (S.decision === "correct") live.appendChild(h("p", { "class": "note warn", html: "<b>Marked correct: the link stays.</b> Step between frames " + a + " and " + b + " with the arrow buttons and compare where the ring sits. In the recorded walkthrough, the reviewer marked this link wrong." }));
    if (S.decision === "unsure") live.appendChild(h("p", { "class": "note", html: "<b>Marked unsure: the link stays.</b> Unsure is one of the three answers the product records. To see a correction here, mark the link wrong." }));
    if (S.decision === "wrong") {
      var fs = h("fieldset", { "class": "fixes" }, [h("legend", { text: "Choose the fix" })]);
      [["unlink", "Unlink", "Remove this link. Edit step: <code>unlink " + a + ":3 → " + b + ":3</code>"], ["relink", "Relink", "Connect the detection in frame " + a + " to a different detection in frame " + b + "."]].forEach(function (o) {
        var input = h("input", { type: "radio", name: "fix", value: o[0], checked: S.fix === o[0], on: { change: function () { S.fix = o[0]; render(); var el = body.querySelector("input[name=fix]:checked"); if (el) el.focus({ preventScroll: true }); } } });
        fs.appendChild(h("label", { "class": "fix" }, [input, h("span", null, [h("b", { text: o[1] }), h("span", { html: o[2] })])]));
      });
      live.appendChild(fs);
      if (S.fix === "relink") live.appendChild(h("p", { "class": "note", text: "Relink is one of the product's edit steps, but the recorded walkthrough removed this link instead. This demo replays that recorded correction, so only Unlink can be applied here." }));
      live.appendChild(h("button", { type: "button", "class": "pbtn", disabled: S.fix !== "unlink", text: "Record the decision", on: { click: function () {
        if (first) { setView(1, true); S.card = 2; S.decision = null; S.fix = null; seek(65); render(); focusHeading(); bringViewer(); }
        else { setView(2, true); setStep(3); seek(65); render(); focusHeading(); bringViewer(); }
      } } }));
    }
  }
  function stepCompare() {
    var st = D.stats, m = D.movie;
    body.appendChild(h("h3", { text: "What your two decisions changed." }));
    // the before/after control comes first, so on a phone it sits right under the frames it changes
    var cmpState = h("p", { "class": "cmp-state", "aria-live": "polite" });
    function showState() { cmpState.innerHTML = "The movie, timeline and table show <b>" + (S.view === 2 ? "the corrected result" : "the result as tracked") + "</b>."; }
    var cmp = h("button", { type: "button", "class": "pbtn secondary", "aria-pressed": "false", text: "Compare: show it as tracked", on: { click: function () {
      var back = S.view === 2; setView(back ? 0 : 2, true); cmp.textContent = back ? "Compare: show it corrected" : "Compare: show it as tracked"; cmp.setAttribute("aria-pressed", String(back)); showState();
    } } });
    showState();
    body.appendChild(h("div", { "class": "cmp-row" }, [cmp, cmpState]));
    body.appendChild(h("ul", { "class": "changes" }, [
      h("li", { html: "<span><b>One track became three in the tracking result.</b> Track 3 covered the whole movie. The corrected result has track 75 (frames 0 to 64), track 76 (frame 65 only) and track 77 (frames 66 to 189).</span>" }),
      h("li", { html: "<span><b>An ending and a beginning reappeared.</b> One track now ends at frame 64 and another starts at frame 66. As tracked, both were hidden inside a single track observed for " + st.as_tracked["3"].duration_min + " min.</span>" }),
      h("li", { html: "<span><b>The jumps left the measurements.</b> Largest single-frame step: " + st.as_tracked["3"].max_step_um.toFixed(2) + " µm before, at most " + Math.max(st.corrected["75"].max_step_um, st.corrected["77"].max_step_um).toFixed(2) + " µm after. Net displacement: " + st.as_tracked["3"].net_um.toFixed(2) + " µm before; " + st.corrected["75"].net_um.toFixed(2) + " µm and " + st.corrected["77"].net_um.toFixed(2) + " µm after.</span>" }),
      h("li", { html: "<span><b>Nothing else moved.</b> " + fmt(m.detections) + " detections before and after; " + fmt(m.links) + " links before, " + fmt(m.links_corrected) + " after.</span>" })
    ]));
    body.appendChild(h("button", { type: "button", "class": "pbtn", text: "Export to TrackMate", on: { click: function () { setView(2, false); setStep(4); render(); focusHeading(); } } }));
    body.appendChild(h("p", { "class": "note", text: "Only these two links were reviewed. Whether tracks 75 and 77 each follow one cell throughout was not checked." }));
  }
  function stepExport() {
    var m = D.movie;
    body.appendChild(h("h3", { text: "What Finish would write." }));
    body.appendChild(h("div", { "class": "receipt" }, [
      h("h4", { text: "Corrected TrackMate session · summary" }),
      h("dl", null, [
        h("dt", { text: "Detections" }), h("dd", { html: fmt(m.detections) + "<small>unchanged</small>" }),
        h("dt", { text: "Links" }), h("dd", { html: fmt(m.links_corrected) + "<small>" + fmt(m.links) + " minus the 2 removed</small>" }),
        h("dt", { text: "Tracks" }), h("dd", { html: m.tracks_corrected + "<small>" + m.tracks + " before</small>" }),
        h("dt", { text: "Edit log" }), h("dd", { html: "2 decisions<small>2 edit steps</small>" }),
        h("dt", { text: "Your original files" }), h("dd", { text: "only read" })
      ]),
      h("div", { "class": "ops" }, [h("code", { text: "unlink 65:3 → 66:3" }), h("code", { text: "unlink 64:3 → 65:3" })])
    ]));
    body.appendChild(h("p", { html: "In the installed product, <b>Finish</b> applies the edit log, validates the corrected result and writes a TrackMate session. TrackMate's own reader in Fiji then reopens it and checks that the file contains the detections and links in the corrected tracking result; it does not validate biological identity. In the recorded walkthrough, this correction passed that readback." }));
    body.appendChild(h("p", { "class": "note", text: "This web demo writes no file and sends nothing. The numbers above are those of the recorded walkthrough." }));
    body.appendChild(h("a", { "class": "pbtn", href: "#access", text: "Request evaluation access" }));
    var a = body.lastChild; a.style.display = "grid"; a.style.placeItems = "center"; a.style.textDecoration = "none";
  }

  /* ---- wiring ---- */
  bPlay.addEventListener("click", function () { setPlaying(!S.playing); });
  bPrev.addEventListener("click", function () { setPlaying(false); seek(S.t - 1); });
  bNext.addEventListener("click", function () { setPlaying(false); seek(S.t + 1); });
  bJump.addEventListener("click", function () { setPlaying(false); seek(65); });
  scrub.addEventListener("input", function () { setPlaying(false); seek(Number(scrub.value), true); });
  scrub.addEventListener("change", describe);
  tOut.addEventListener("change", draw); tTrail.addEventListener("change", draw);
  bReset.addEventListener("click", function () {
    setPlaying(false); S.card = 1; S.decision = null; S.fix = null; setView(0, true); setStep(1); seek(D.window[0]); render(); focusHeading();
  });
  var rz = 0; window.addEventListener("resize", function () { window.clearTimeout(rz); rz = window.setTimeout(function () { if (S.loaded) { draw(); timeline(); } }, 120); });
  doc.addEventListener("visibilitychange", function () { if (doc.hidden && S.playing) setPlaying(false); });

  function ready() {
    D.frames.forEach(function (dets, i) { dets.forEach(function (d) { (cent[d.k] = cent[d.k] || {})[D.window[0] + i] = d.c; }); });
    S.loaded = true; msg.classList.add("gone");
    [bPlay, bPrev, bNext, bJump, scrub].forEach(function (el) { el.disabled = false; });
    scrub.min = D.window[0]; scrub.max = D.window[1];
    var frac = (65 - D.window[0]) / (D.window[1] - D.window[0]);
    scrubFlag.style.left = "calc(9px + (100% - 18px) * " + frac.toFixed(4) + " - 1px)";
    setView(0, false); seek(D.window[0], true); render();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(draw);
  }
  function fail() { msg.textContent = "The footage could not be loaded. Reload the page, or watch the recorded walkthrough below."; }
  var started = false;
  function load() {
    if (started) return; started = true;
    var pJson = fetch("assets/data/demo.json").then(function (r) { if (!r.ok) throw new Error("data"); return r.json(); });
    var pImg = new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = "assets/img/frames-atlas.webp"; });
    Promise.all([pJson, pImg]).then(function (r) { D = r[0]; atlas = r[1]; ready(); }).catch(fail);
  }
  render();
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) { if (en.some(function (e) { return e.isIntersecting; })) { io.disconnect(); load(); } }, { rootMargin: "900px 0px" });
    io.observe(app);
  } else load();
})();
