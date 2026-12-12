/* Cell Link Review website: page behaviour (navigation, hero strip, error explainer, access form).
   Purpose-built for this site. No product code, no network requests. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  root.classList.add("js");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, el) { return (el || doc).querySelector(s); }
  function $all(s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); }
  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs) {
    var e = doc.createElementNS(SVGNS, name);
    for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]); }
    return e;
  }

  var printExample = $("#print-example");
  if (printExample) {
    printExample.hidden = false;
    printExample.addEventListener("click", function () { window.print(); });
    return;
  }

  /* ---------- header ---------- */
  var header = $("#site-header"), nav = $("#site-nav"), navToggle = $("#nav-toggle");
  function onScroll() { if (header) header.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) { nav.classList.remove("open"); navToggle.setAttribute("aria-expanded", "false"); }
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); navToggle.setAttribute("aria-expanded", "false"); navToggle.focus(); }
    });
  }
  if ("IntersectionObserver" in window && nav) {
    var links = {};
    $all("a", nav).forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var owner = { top: null, access: null };          // sections without their own nav entry
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = Object.prototype.hasOwnProperty.call(owner, en.target.id) ? owner[en.target.id] : en.target.id;
        Object.keys(links).forEach(function (k) { links[k].removeAttribute("aria-current"); });
        if (id && links[id]) links[id].setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $all("main > section[id]").forEach(function (s) { navObs.observe(s); });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = $all(".section-head, .explainer, .demo-app, .howgrid, .walk, .verif, .two-col > .col, .access-grid > *");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); ro.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { el.classList.add("reveal"); ro.observe(el); });
    // never leave content hidden if the observer does not fire (print, odd embeds)
    window.setTimeout(function () { revealEls.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in"); }); }, 1200);
  }

  /* ---------- hero strip ---------- */
  (function () {
    var strip = $("#hero-strip"); if (!strip) return;
    var tabs = $all(".phase-tab", strip), cap = $("#strip-caption"), pauseBtn = $("#strip-pause"), scroller = $("#strip-scroller");
    var order = ["tracked", "flagged", "fixed"];
    var hold = { tracked: 2800, flagged: 4200, fixed: 4600 };
    var captions = {
      tracked: "Track 3 follows one cell, jumps to another in frame 65, then jumps again.",
      flagged: "The link from frame 65 to 66 ranked first for review. The previous link ranked seventh.",
      fixed: "Removing the two links splits track 3 into three segments. Frame 65 stands alone."
    };
    var timer = null, paused = reduceMotion, userStopped = false;
    function set(phase, announce) {
      strip.setAttribute("data-phase", phase);
      tabs.forEach(function (t) { t.setAttribute("aria-pressed", String(t.getAttribute("data-phase") === phase)); });
      if (cap) { cap.setAttribute("aria-live", announce ? "polite" : "off"); cap.textContent = captions[phase]; }
    }
    function next() {
      var cur = strip.getAttribute("data-phase");
      set(order[(order.indexOf(cur) + 1) % order.length], false);
      schedule();
    }
    function schedule() {
      window.clearTimeout(timer);
      if (paused) return;
      timer = window.setTimeout(next, hold[strip.getAttribute("data-phase")] || 3000);
    }
    function setPaused(p) {
      paused = p;
      if (pauseBtn) { pauseBtn.dataset.paused = String(p); pauseBtn.setAttribute("aria-label", p ? "Play animation" : "Pause animation"); var pl = pauseBtn.querySelector(".pp-label"); if (pl) pl.textContent = p ? "Play" : "Pause"; }
      schedule();
    }
    tabs.forEach(function (t) {
      t.addEventListener("click", function () { userStopped = true; setPaused(true); set(t.getAttribute("data-phase"), true); });
    });
    if (pauseBtn) pauseBtn.addEventListener("click", function () { userStopped = !paused; setPaused(!paused); });
    if (reduceMotion) { set("flagged", false); setPaused(true); }
    else {
      set("tracked", false);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) {
          if (userStopped) return;
          setPaused(!en[0].isIntersecting);
        }, { threshold: 0.25 }).observe(strip);
      } else { schedule(); }
    }
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) window.clearTimeout(timer); else schedule(); });
    function centre() { if (scroller && scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) * 0.56; }
    centre(); window.addEventListener("load", centre);
  })();

  /* ---------- tracking-error explainer (schematic) ---------- */
  (function () {
    var svg = $("#ex-svg"); if (!svg) return;
    var COLX = [46, 138, 230, 322, 414];
    var COLOR = { A: "#6cc0f0", B: "#e58fc0", C: "#8fd6a4", M: "#6cc0f0", d1: "#4aa8e0", d2: "#b5e0f8", N: "#e58fc0" };
    function chain(cell, ys, f0, trk) { return ys.map(function (y, i) { return { id: cell + (f0 + i), cell: cell, f: f0 + i, y: y, trk: trk[i] }; }); }
    function seq(ids) { var out = []; for (var i = 0; i < ids.length - 1; i++) out.push([ids[i], ids[i + 1]]); return out; }
    var SCENES = {
      "switch": {
        title: "Identity switch",
        what: "Two cells pass each other. The tracker links each one to the other, and both tracks carry on as if nothing had happened.",
        cells: chain("A", [84, 110, 132, 178, 208], 0, [1, 1, 1, 2, 2]).concat(chain("B", [214, 190, 170, 124, 96], 0, [2, 2, 2, 1, 1])),
        truth: seq(["A0", "A1", "A2", "A3", "A4"]).concat(seq(["B0", "B1", "B2", "B3", "B4"])),
        tracker: seq(["A0", "A1", "A2"]).concat(seq(["B0", "B1", "B2"]), [["A3", "A4"], ["B3", "B4"]]),
        bad: [["A2", "B3"], ["B2", "A3"]], missing: [], marks: [[268, 104, "wrong links", 2]],
        tracks: [{ name: "Track 1", bar: ["A", "A", "A", "B", "B"] }, { name: "Track 2", bar: ["B", "B", "B", "A", "A"] }],
        cons: [["Lineage", "Each track now holds two half-histories, so later divisions are credited to the wrong ancestor."], ["Track length", "Looks normal, which is why the error is easy to miss."], ["Movement", "Each track appears to turn back at the point where the real cell kept going."]]
      },
      "false": {
        title: "False link",
        what: "One cell is lost and another appears somewhere else. The tracker joins them, so one track switches from the first cell to the second. The real example in the demo below is of this kind.",
        cells: chain("A", [70, 76, 80], 0, [1, 1, 1]).concat(chain("C", [180, 176], 3, [1, 1]), chain("B", [246, 250, 246, 250, 246], 0, [2, 2, 2, 2, 2])),
        truth: seq(["A0", "A1", "A2"]).concat([["C3", "C4"]], seq(["B0", "B1", "B2", "B3", "B4"])),
        tracker: seq(["A0", "A1", "A2"]).concat([["C3", "C4"]], seq(["B0", "B1", "B2", "B3", "B4"])),
        bad: [["A2", "C3"]], missing: [], marks: [[326, 118, "wrong link", 2]],
        tracks: [{ name: "Track 1", bar: ["A", "A", "A", "C", "C"] }, { name: "Track 2", bar: ["B", "B", "B", "B", "B"] }],
        cons: [["Lineage", "An ending and a beginning vanish from the record: two cells are counted as one."], ["Track length", "Too long. One track now spans two cells."], ["Velocity", "The jump between the two cells reads as a burst of movement."]]
      },
      "missed": {
        title: "Missed link",
        what: "The same cell is there in every frame, but one link is not made. Its history breaks into two fragments.",
        cells: chain("A", [96, 102, 108, 113, 118], 0, [1, 1, 3, 3, 3]).concat(chain("B", [226, 222, 225, 220, 223], 0, [2, 2, 2, 2, 2])),
        truth: seq(["A0", "A1", "A2", "A3", "A4"]).concat(seq(["B0", "B1", "B2", "B3", "B4"])),
        tracker: [["A0", "A1"], ["A2", "A3"], ["A3", "A4"]].concat(seq(["B0", "B1", "B2", "B3", "B4"])),
        bad: [], missing: [["A1", "A2"]], marks: [[184, 74, "not linked", 1]],
        tracks: [{ name: "Track 1", bar: ["A", "A", null, null, null] }, { name: "Track 3", bar: [null, null, "A", "A", "A"] }, { name: "Track 2", bar: ["B", "B", "B", "B", "B"] }],
        cons: [["Lineage", "The second fragment starts with no past: its ancestry is lost."], ["Track length", "Too short, twice. Cell-cycle durations are underestimated."], ["Counts", "One cell is counted as two tracks."]]
      },
      "division": {
        title: "Wrong division",
        what: "A cell divides, but the tracker gives one daughter to a neighbouring cell. A division is recorded for the wrong mother, and the real one is missed.",
        cells: chain("M", [98, 100], 0, [1, 1]).concat(chain("d1", [74, 60, 52], 2, [1, 1, 1]), chain("d2", [150, 156, 160], 2, [3, 3, 3]), chain("N", [198, 190, 198, 208, 214], 0, [2, 2, 2, 2, 2])),
        truth: [["M0", "M1"], ["M1", "d12"], ["M1", "d22"], ["d12", "d13"], ["d13", "d14"], ["d22", "d23"], ["d23", "d24"]].concat(seq(["N0", "N1", "N2", "N3", "N4"])),
        tracker: [["M0", "M1"], ["M1", "d12"], ["d12", "d13"], ["d13", "d14"], ["d22", "d23"], ["d23", "d24"]].concat(seq(["N0", "N1", "N2", "N3", "N4"])),
        bad: [["N1", "d22"]], missing: [["M1", "d22"]], marks: [],
        tracks: [{ name: "Track 1", bar: ["M", "M", "d1", "d1", "d1"] }, { name: "Track 2", bar: ["N", "N", "N", "N", "N"] }, { name: "Track 3", sub: "daughter of 2", bar: [null, null, "d2", "d2", "d2"] }],
        cons: [["Lineage", "One family tree loses a branch and another gains one that is not its own."], ["Divisions", "The real mother shows no division. The neighbour shows one it never had."], ["Counts", "Generation and progeny counts are wrong for both families."]]
      }
    };
    var view = "tracker", current = "switch";
    var tabs = $all("[role=tab]", $("#explainer")), panel = $("#ex-panel");
    var bTracker = $("#ex-view-tracker"), bTruth = $("#ex-view-truth");

    function render(animate) {
      var sc = SCENES[current], byId = {};
      while (svg.lastChild && svg.lastChild.nodeName !== "title") svg.removeChild(svg.lastChild);
      var gCols = svgEl("g", {}), gLinks = svgEl("g", {}), gCells = svgEl("g", {});
      COLX.forEach(function (x, i) {
        gCols.appendChild(svgEl("line", { x1: x, y1: 38, x2: x, y2: 284, "class": "col-line" }));
        var t = svgEl("text", { x: x, y: 24, "class": "col-label" }); t.textContent = i === 0 ? "t" : "t+" + i; gCols.appendChild(t);
      });
      sc.cells.forEach(function (c) { byId[c.id] = c; });
      var timed = [];
      function addLink(pair, cls, group) {
        var a = byId[pair[0]], b = byId[pair[1]];
        var dx = COLX[b.f] - COLX[a.f], dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len, r = 15;
        var p = svgEl("path", { d: "M" + (COLX[a.f] + ux * r) + " " + (a.y + uy * r) + "L" + (COLX[b.f] - ux * r) + " " + (b.y - uy * r), "class": "elink " + cls, "data-view": group });
        gLinks.appendChild(p); timed.push([p, a.f * 150 + 90]);
      }
      (sc.marks || []).forEach(function (mk) {
        var m = svgEl("text", { x: mk[0], y: mk[1], "class": "mark", "data-view": "tracker" }); m.textContent = mk[2];
        gLinks.appendChild(m); timed.push([m, mk[3] * 150 + 260]);
      });
      sc.truth.forEach(function (p) { addLink(p, "truth", "truth"); });
      sc.tracker.forEach(function (p) { addLink(p, "ok", "tracker"); });
      sc.bad.forEach(function (p) { addLink(p, "bad", "tracker"); });
      sc.missing.forEach(function (p) { addLink(p, "missing", "tracker"); });
      sc.cells.forEach(function (c) {
        var circ = svgEl("circle", { cx: COLX[c.f], cy: c.y, r: 14.5, fill: COLOR[c.cell], "class": "cell" });
        var l1 = svgEl("text", { x: COLX[c.f], y: c.y + 4.5, "class": "cell-label", "data-view": "tracker" }); l1.textContent = String(c.trk);
        var l2 = svgEl("text", { x: COLX[c.f], y: c.y + 4.5, "class": "cell-label", "data-view": "truth" }); l2.textContent = c.cell;
        gCells.appendChild(circ); gCells.appendChild(l1); gCells.appendChild(l2);
        timed.push([circ, c.f * 150]); timed.push([l1, c.f * 150]); timed.push([l2, c.f * 150]);
      });
      svg.appendChild(gCols); svg.appendChild(gLinks); svg.appendChild(gCells);
      function show() {
        timed.forEach(function (t) {
          var el = t[0], v = el.getAttribute("data-view");
          el.style.transitionDelay = (animate && !reduceMotion ? t[1] : 0) + "ms";
          el.classList.toggle("hide", !!v && v !== view);
        });
      }
      if (animate && !reduceMotion) {
        timed.forEach(function (t) { t[0].classList.add("hide"); });
        window.requestAnimationFrame(function () { window.requestAnimationFrame(show); });
      } else show();
      svg._timed = timed;

      $("#ex-what").textContent = sc.what;
      var tr = $("#ex-tracks"); tr.textContent = "";
      var cap = doc.createElement("p"); cap.className = "cap"; cap.textContent = "What the analysis receives"; tr.appendChild(cap);
      sc.tracks.forEach(function (t) {
        var row = doc.createElement("div"); row.className = "ex-track";
        var nm = doc.createElement("span"); nm.className = "nm"; nm.textContent = t.name;
        if (t.sub) { var sm = doc.createElement("small"); sm.textContent = t.sub; nm.appendChild(sm); }
        var bar = doc.createElement("span"); bar.className = "bar"; bar.setAttribute("role", "img");
        bar.setAttribute("aria-label", t.name + ": " + t.bar.map(function (b) { return b ? "cell " + b : "no detection"; }).join(", "));
        t.bar.forEach(function (b) { var i = doc.createElement("i"); if (b) { i.style.background = COLOR[b]; i.textContent = b; } else i.className = "empty"; bar.appendChild(i); });
        row.appendChild(nm); row.appendChild(bar); tr.appendChild(row);
      });
      var cons = $("#ex-cons"); cons.textContent = "";
      sc.cons.forEach(function (c) {
        var li = doc.createElement("li"), k = doc.createElement("span"), v = doc.createElement("span");
        k.className = "k"; k.textContent = c[0]; v.textContent = c[1]; li.appendChild(k); li.appendChild(v); cons.appendChild(li);
      });
      var title = $("#ex-svg-title");
      if (title) title.textContent = "Schematic, " + sc.title.toLowerCase() + ": " + sc.what;
    }
    function setView(v) {
      view = v;
      bTracker.setAttribute("aria-pressed", String(v === "tracker")); bTruth.setAttribute("aria-pressed", String(v === "truth"));
      (svg._timed || []).forEach(function (t) {
        var el = t[0], dv = el.getAttribute("data-view");
        el.style.transitionDelay = "0ms";
        el.classList.toggle("hide", !!dv && dv !== view);
      });
    }
    function select(name, focus) {
      current = name;
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-scene") === name;
        t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
        if (on) { panel.setAttribute("aria-labelledby", t.id); if (focus) t.focus(); }
      });
      view = "tracker"; bTracker.setAttribute("aria-pressed", "true"); bTruth.setAttribute("aria-pressed", "false");
      render(true);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t.getAttribute("data-scene"), false); });
      t.addEventListener("keydown", function (e) {
        var j = null;
        if (e.key === "ArrowRight") j = (i + 1) % tabs.length; else if (e.key === "ArrowLeft") j = (i + tabs.length - 1) % tabs.length;
        else if (e.key === "Home") j = 0; else if (e.key === "End") j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j].getAttribute("data-scene"), true); }
      });
    });
    bTracker.addEventListener("click", function () { setView("tracker"); });
    bTruth.addEventListener("click", function () { setView("truth"); });
    $("#ex-replay").addEventListener("click", function () { render(true); });
    render(false);
    if ("IntersectionObserver" in window && !reduceMotion) {
      var once = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { render(true); once.disconnect(); } }, { threshold: 0.4 });
      once.observe(svg);
    }
  })();

  // Keep old section links useful when their technical detail is collapsed.
  function openSection(hash) {
    var target = doc.getElementById(hash.slice(1));
    if (target && target.matches("details.fold")) target.open = true;
  }
  openSection(location.hash);
  window.addEventListener("hashchange", function () { openSection(location.hash); });
  $all('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function () { openSection(link.hash); });
  });

  /* ---------- workflow check ---------- */
  var choices = $(".fit-options");
  if (choices) {
    var buttons = $all("button", choices);
    function choose(active) {
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === active));
        doc.getElementById(b.getAttribute("aria-controls")).hidden = b !== active;
      });
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { choose(b); });
    });
    choose(buttons[0]);
    choices.hidden = false;
  }

  /* ---------- copy helpers ---------- */
  function copyText(text, done) {
    function fallback() {
      var ta = doc.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.className = "sr-only";
      doc.body.appendChild(ta); ta.select(); var ok = false;
      try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
      doc.body.removeChild(ta); done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    else fallback();
  }
  $all("[data-copy]").forEach(function (b) {
    var label = b.textContent;
    b.addEventListener("click", function () {
      copyText(b.getAttribute("data-copy"), function (ok) {
        b.textContent = ok ? "Copied" : "Select and copy the address";
        window.setTimeout(function () { b.textContent = label; }, 2200);
      });
    });
  });

  /* ---------- access form: drafts an email, sends nothing itself ---------- */
  (function () {
    var form = $("#access-form"); if (!form) return;
    var TO = "cnaugle04@gmail.com";
    var err = $("#form-error"), result = $("#form-result"), status = $("#form-status"), out = $("#request-text");
    function val(n) { return (form.elements[n].value || "").trim(); }
    var setup = form.elements.setup;
    var manuallyChosen = !!setup.value;
    setup.addEventListener("change", function () { manuallyChosen = true; });
    $all("[data-setup]").forEach(function (a) {
      a.addEventListener("click", function () {
        if (manuallyChosen) return;
        setup.value = a.getAttribute("data-setup");
        result.hidden = true;
      });
    });
    function validate() {
      var problems = [], first = null;
      [["name", "your name"], ["institution", "your institution"], ["email", "an email address"]].forEach(function (f) {
        var el = form.elements[f[0]], bad = !val(f[0]) || (f[0] === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email")));
        el.setAttribute("aria-invalid", String(bad));
        if (bad) { problems.push(f[1]); first = first || el; }
      });
      if (!form.elements.consent.checked) { problems.push("your agreement to send these details"); first = first || form.elements.consent; }
      if (problems.length) {
        err.textContent = "Please add " + problems.join(", ").replace(/, ([^,]*)$/, " and $1") + ".";
        err.hidden = false; first.focus(); return false;
      }
      err.hidden = true; return true;
    }
    function compose() {
      var lines = [
        "Hi Colin,", "",
        "I’d like to check whether Cell Link Review fits our lab’s workflow.", "",
        "Name: " + val("name"),
        "Institution: " + val("institution"),
        "Email: " + val("email")
      ];
      if (val("setup")) lines.push("Starting point: " + setup.options[setup.selectedIndex].text);
      if (val("goal")) lines.push("", val("goal"));
      lines.push("", "I agree that Colin Naugle may use these details to handle my request and any evaluation that follows.");
      return { subject: "Cell Link Review evaluation access: " + val("institution"), body: lines.join("\n") };
    }
    function showResult(msg, m) {
      out.value = "To: " + TO + "\nSubject: " + m.subject + "\n\n" + m.body;
      status.textContent = msg; result.hidden = false;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate()) return;
      var m = compose();
      showResult("Review the draft in your email app before you send it.", m);
      window.location.href = "mailto:" + TO + "?subject=" + encodeURIComponent(m.subject) + "&body=" + encodeURIComponent(m.body);
    });
    $("#copy-request").addEventListener("click", function () {
      if (!validate()) return;
      var m = compose();
      copyText("To: " + TO + "\nSubject: " + m.subject + "\n\n" + m.body, function (ok) {
        showResult(ok ? "Copied. Paste it into an email to " + TO + "." : "Copying was blocked by the browser. Select the text below and copy it.", m);
        if (!ok) { out.focus(); out.select(); }
      });
    });
    form.hidden = false;
    form.addEventListener("input", function (e) { result.hidden = true; if (e.target.getAttribute && e.target.getAttribute("aria-invalid") === "true") e.target.setAttribute("aria-invalid", "false"); });
  })();
})();
