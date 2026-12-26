// The "tracking display" screens: a made-up map with made-up planes, boats and
// satellites. Nothing here is received or live data.
// Part 1 is the simulation (no DOM, tested with "node --test test/").
// Part 2 draws it, using <body data-mode="..."> and config.js.
// Modes: starting, brb, ending and background (no title).
(function () {
  "use strict";

  /* ================= part 1: simulation ================= */

  var MAX_DT = 0.25;
  var KM_PER_PX = 0.35;
  var LOCK_SECONDS = 6;
  var CARD = { x: 1450, y: 40, w: 430, h: 300 };      // target card, top right
  var STATION = { x: 1240, y: 430 };
  var CAPS = { aircraft: 24, vessel: 18, satellite: 0 };
  var RANGE = { aircraft: [9, 11], vessel: [6, 8], satellite: [2, 3] };

  // Invented coast: land is above this line, sea below it.
  var COAST = [
    [-120, 520], [90, 497], [240, 508], [420, 545], [520, 533], [610, 515], [690, 478],
    [760, 452], [830, 468], [900, 478], [975, 515], [1040, 537], [1095, 522], [1150, 502],
    [1250, 494], [1340, 510], [1385, 488], [1420, 456], [1462, 438], [1500, 384],
    [1548, 372], [1600, 398], [1660, 432], [1720, 452], [1785, 440], [1850, 418],
    [1930, 444], [2040, 434]
  ];

  function island(cx, cy, radii) {
    var pts = radii.map(function (r, i) {
      var a = i / radii.length * Math.PI * 2;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.66];
    });
    return { cx: cx, cy: cy, points: pts };
  }

  var ISLANDS = [
    island(830, 724, [46, 38, 30, 44, 56, 42, 34, 40, 30, 36]),
    island(1585, 716, [62, 50, 56, 38, 44, 66, 52, 40, 48, 36, 54]),
    island(1660, 752, [18, 14, 20, 12, 16, 13])
  ];

  // Shipping lanes. Their ends are hidden: under the left panel, past the right
  // edge or behind the footer, so boats never appear out of nowhere.
  var LANES = [
    [[545, 622], [760, 602], [900, 590], [1150, 593], [1400, 577], [1650, 546], [1955, 530]],
    [[545, 862], [700, 852], [880, 838], [1100, 790], [1350, 800], [1700, 858], [1955, 878]],
    [[1050, 1052], [1120, 884], [1180, 704], [1300, 630], [1500, 608], [1720, 606], [1955, 622]],
    [[1955, 790], [1760, 800], [1450, 884], [1330, 960], [1290, 1052]],
    [[545, 706], [670, 784], [712, 900], [722, 1052]]
  ];

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function coastY(x) {
    if (x <= COAST[0][0]) return COAST[0][1];
    for (var i = 1; i < COAST.length; i++) {
      if (x <= COAST[i][0]) {
        var a = COAST[i - 1], b = COAST[i];
        return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
      }
    }
    return COAST[COAST.length - 1][1];
  }

  function inPolygon(x, y, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }

  function isSea(x, y) {
    if (y <= coastY(x)) return false;
    for (var i = 0; i < ISLANDS.length; i++) {
      if (inPolygon(x, y, ISLANDS[i].points)) return false;
    }
    return true;
  }

  // Compass bearing in degrees: 0 is up (north), 90 is right (east).
  function bearing(dx, dy) {
    return (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;
  }
  function turnTo(from, to) {
    return ((to - from + 540) % 360) - 180;
  }

  // A lane shifted sideways by "off" pixels, as a path with running lengths.
  function lanePath(lane, off, reverse) {
    var src = reverse ? lane.slice().reverse() : lane;
    var pts = [], len = [0];
    for (var i = 0; i < src.length; i++) {
      var a = src[Math.max(0, i - 1)], b = src[Math.min(src.length - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
      pts.push([src[i][0] - dy / d * off, src[i][1] + dx / d * off]);
      if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    return { pts: pts, len: len, total: len[len.length - 1] };
  }

  function along(path, s) {
    var i = 1;
    while (i < path.pts.length - 1 && s > path.len[i]) i++;
    var a = path.pts[i - 1], b = path.pts[i];
    var f = Math.max(0, Math.min(1, (s - path.len[i - 1]) / (path.len[i] - path.len[i - 1])));
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, course: bearing(b[0] - a[0], b[1] - a[1]) };
  }

  var VESSEL_NAMES = [
    "SEA FOX", "MORNING TIDE", "NORTH WIND", "BLUE HERON", "AMBER GULL", "QUIET HARBOUR",
    "SILVER WAKE", "EAST LANTERN", "RED KITE", "SALT MEADOW", "LONG SWELL", "PALE MOON",
    "COPPER REEF", "GREY PLOVER", "WINTER STAR", "LITTLE AUK", "BRIGHT ANCHOR", "OPEN SKY",
    "DEEP SIGNAL", "STORM PETREL", "GOLDEN BUOY", "STILL WATER", "HIGH BEACON", "SWIFT TERN"
  ];

  function createSim(seed) {
    var rand = mulberry32(seed === undefined ? 1 : seed);
    function between(a, b) { return a + rand() * (b - a); }
    function whole(a, b) { return Math.floor(between(a, b + 1)); }
    function pick(list) { return list[Math.floor(rand() * list.length)]; }

    var sim = {
      time: 0,
      aircraft: [],
      vessels: [],
      satellites: [],
      station: STATION,
      card: CARD,
      map: { coast: COAST, islands: ISLANDS },
      caps: CAPS,
      isSea: isSea,
      lock: { target: null, x: STATION.x, y: STATION.y, since: 0, fromX: STATION.x, fromY: STATION.y, turn: 0 }
    };

    function taken(id) {
      return sim.aircraft.concat(sim.vessels, sim.satellites).some(function (t) { return t.id === id; });
    }
    function freshId(make) {
      var id = make();
      for (var i = 0; taken(id); i++) id = i < 40 ? make() : id + "A";
      return id;
    }

    /* ---- aircraft ---- */

    function newAircraft(anywhere) {
      var x, y, side = whole(0, 3);
      if (anywhere) { x = between(660, 1880); y = between(60, 940); }
      else if (side === 0) { x = between(650, 1430); y = -30; }
      else if (side === 1) { x = 1940; y = between(380, 940); }
      else if (side === 2) { x = between(650, 1850); y = 1030; }
      else { x = 560; y = between(60, 940); }
      var heading = bearing(between(800, 1750) - x, between(200, 850) - y);
      return {
        kind: "aircraft",
        id: freshId(function () { return pick(["FOX", "ANT", "SDR", "BRK", "SKY"]) + whole(101, 989); }),
        x: x, y: y, heading: heading,
        speed: between(18, 30),
        turn: 0, turnWant: 0, turnFor: between(3, 12),
        alt: whole(90, 390) * 100,
        climb: rand() < 0.3 ? between(-30, 30) : 0,
        born: anywhere ? -10 : sim.time,
        trail: [], trailFor: 0
      };
    }

    function moveAircraft(a, dt) {
      a.turnFor -= dt;
      if (a.turnFor <= 0) {
        a.turnFor = between(7, 18);
        a.turnWant = rand() < 0.55 ? 0 : between(-2.6, 2.6);
      }
      a.turn += (a.turnWant - a.turn) * Math.min(1, dt * 0.6);
      a.heading = (a.heading + a.turn * dt + 360) % 360;
      var r = a.heading * Math.PI / 180;
      a.x += Math.sin(r) * a.speed * dt;
      a.y -= Math.cos(r) * a.speed * dt;
      a.alt = Math.max(8000, Math.min(41000, a.alt + a.climb * dt));
      addTrail(a, dt, 0.6, CAPS.aircraft);      // about 14 s of trail
      return a.x >= 540 && a.x <= 1950 && a.y >= -40 && a.y <= 1040;
    }

    function addTrail(t, dt, every, cap) {
      t.trailFor += dt;
      if (t.trailFor >= every) {
        t.trailFor = 0;
        t.trail.push([t.x, t.y]);
        while (t.trail.length > cap) t.trail.shift();
      }
    }

    /* ---- vessels ---- */

    function newVessel(anywhere, slot) {
      var v, tries = 0, path, s, p;
      do {
        var lane = anywhere && tries === 0 ? slot % LANES.length : whole(0, LANES.length - 1);
        path = lanePath(LANES[lane], between(-13, 13), rand() < 0.5);
        s = anywhere ? between(0.08, 0.92) * path.total : 0;
        p = along(path, s);
        tries++;
      } while (tries < 30 && (sim.vessels.some(function (o) { return Math.hypot(o.x - p.x, o.y - p.y) < 130; }) ||
                              (anywhere && (p.x < 660 || p.y > 970))));
      v = {
        kind: "vessel",
        id: freshId(function () { return pick(VESSEL_NAMES); }),
        x: p.x, y: p.y, heading: p.course,
        speed: between(3, 7),
        path: path, s: s,
        born: anywhere ? -10 : sim.time,
        trail: [], trailFor: 0
      };
      // Give a boat that is already under way the wake it would have had.
      if (anywhere) {
        for (var i = 14; i > 0; i--) {
          var back = s - i * v.speed * 2;
          if (back > 0) { var q = along(path, back); v.trail.push([q.x, q.y]); }
        }
      }
      return v;
    }

    function moveVessel(v, dt) {
      v.s += v.speed * dt;
      var p = along(v.path, v.s);
      v.x = p.x;
      v.y = p.y;
      v.heading = (v.heading + turnTo(v.heading, p.course) * Math.min(1, dt * 0.5) + 360) % 360;
      addTrail(v, dt, 2, CAPS.vessel);
      return v.s < v.path.total;
    }

    /* ---- satellites ---- */

    function newSatellite(anywhere) {
      var south = rand() < 0.5;
      var slant = between(9, 30) * (rand() < 0.5 ? -1 : 1);
      var heading = ((south ? 180 : 0) + slant + 360) % 360;
      var r = heading * Math.PI / 180;
      var drift = Math.sin(r) / Math.abs(Math.cos(r)) * 1064;   // sideways movement over one crossing
      var x = between(Math.max(660, 660 - drift), Math.min(1860, 1860 - drift));
      var y = south ? -30 : 1034;
      if (anywhere) {
        var f = between(0.2, 0.8);
        x += drift * f;
        y += (south ? 1064 : -1064) * f;
      }
      return {
        kind: "satellite",
        id: freshId(function () { return pick(["FOXSAT-", "SKYLIVE-", "ORBIT-", "KITE-"]) + whole(1, 9); }),
        x: x, y: y, heading: heading,
        speed: between(70, 110),
        alt: whole(48, 120) * 10,
        born: anywhere ? -10 : sim.time,
        trail: []
      };
    }

    function moveSatellite(t, dt) {
      var r = t.heading * Math.PI / 180;
      t.x += Math.sin(r) * t.speed * dt;
      t.y -= Math.cos(r) * t.speed * dt;
      return t.x >= -40 && t.x <= 1960 && t.y >= -40 && t.y <= 1044;
    }

    /* ---- populations ---- */

    var groups = [
      { kind: "aircraft", list: "aircraft", make: newAircraft, move: moveAircraft, want: 10 },
      { kind: "vessel", list: "vessels", make: newVessel, move: moveVessel, want: 7 },
      { kind: "satellite", list: "satellites", make: newSatellite, move: moveSatellite, want: 2 }
    ];
    groups.forEach(function (g) {
      for (var i = 0; i < g.want; i++) sim[g.list].push(g.make(true, i));
      g.changeAt = between(30, 90);
    });

    // The wanted number drifts now and then so the counters are not frozen. A
    // target is only dropped by leaving the screen, and is always replaced when
    // the count falls below what is wanted.
    function populate(g, dt) {
      var list = sim[g.list];
      for (var i = list.length - 1; i >= 0; i--) {
        if (!g.move(list[i], dt)) list.splice(i, 1);
      }
      if (sim.time >= g.changeAt) {
        g.changeAt = sim.time + between(40, 110);
        g.want = whole(RANGE[g.kind][0], RANGE[g.kind][1]);
      }
      while (list.length < g.want) list.push(g.make(false, list.length));
    }

    /* ---- tracking lock ---- */

    function lockable(t) {
      return t.x >= 690 && t.x <= 1860 && t.y >= 60 && t.y <= 940 &&
        !(t.x > CARD.x - 40 && t.y < CARD.y + CARD.h + 40);
    }
    sim.lockable = lockable;

    function canChoose(t) {
      if (!lockable(t)) return false;
      var r = t.heading * Math.PI / 180, ahead = t.kind === "vessel" ? 0 : 3.5;
      return lockable({ x: t.x + Math.sin(r) * t.speed * ahead, y: t.y - Math.cos(r) * t.speed * ahead });
    }

    function updateLock() {
      var lock = sim.lock;
      var old = lock.target;
      var alive = old && sim[old.kind === "aircraft" ? "aircraft" : old.kind === "vessel" ? "vessels" : "satellites"].indexOf(old) >= 0;
      if (!alive || !lockable(old) || sim.time - lock.since >= LOCK_SECONDS) {
        var next = null;
        for (var i = 0; i < 3 && !next; i++) {
          var g = groups[(lock.turn + i) % 3];
          var choices = sim[g.list].filter(function (t) { return t !== old && canChoose(t); });
          if (choices.length) {
            next = pick(choices);
            lock.turn = (lock.turn + i + 1) % 3;
          }
        }
        if (!next && alive && lockable(old)) next = old;
        lock.target = next;
        lock.since = sim.time;
        lock.fromX = lock.x;
        lock.fromY = lock.y;
      }
      if (lock.target) {
        var f = Math.min(1, (sim.time - lock.since) / 1.1);
        f = f * f * (3 - 2 * f);
        lock.x = lock.fromX + (lock.target.x - lock.fromX) * f;
        lock.y = lock.fromY + (lock.target.y - lock.fromY) * f;
      }
    }

    sim.step = function (dt) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, MAX_DT);
      sim.time += dt;
      groups.forEach(function (g) { populate(g, dt); });
      updateLock();
    };

    /* ---- card values, all worked out from the state ---- */

    sim.readout = function (t) {
      var dx = t.x - STATION.x, dy = t.y - STATION.y;
      var range = Math.hypot(dx, dy) * KM_PER_PX;
      var hdg = Math.round(t.heading) % 360;
      function row(label, value, text) { return { label: label, value: value, text: text }; }
      function deg(n) { return ("00" + n).slice(-3) + "\u00b0"; }
      var rows;
      if (t.kind === "aircraft") {
        var alt = Math.round(t.alt / 100) * 100, kt = Math.round(t.speed * 16);
        rows = [
          row("ALT", alt, String(alt).replace(/\B(?=(\d{3})+$)/g, ",") + " ft"),
          row("SPD", kt, kt + " kt"),
          row("HDG", hdg, deg(hdg)),
          row("RNG", Math.round(range), Math.round(range) + " km")
        ];
      } else if (t.kind === "vessel") {
        var sog = Math.round(t.speed * 25) / 10, km = Math.round(range * 10) / 10;
        rows = [
          row("SPD", sog, sog.toFixed(1) + " kt"),
          row("COG", hdg, deg(hdg)),
          row("RNG", km, km.toFixed(1) + " km")
        ];
      } else {
        // Satellites use a much wider ground scale than the local map.
        var ground = Math.hypot(dx, dy) * 3;
        var az = Math.round(bearing(dx, dy)) % 360;
        var el = Math.round(Math.atan2(t.alt, ground) * 180 / Math.PI);
        var slant = Math.round(Math.hypot(ground, t.alt));
        rows = [
          row("ALT", t.alt, t.alt + " km"),
          row("AZ", az, deg(az)),
          row("EL", el, el + "\u00b0"),
          row("RNG", slant, slant + " km")
        ];
      }
      return { kind: t.kind, id: t.id, rows: rows };
    };

    updateLock();
    return sim;
  }

  if (typeof module !== "undefined") module.exports = createSim;
  if (typeof document === "undefined") return;

  /* ================= part 2: the screen ================= */

  var cfg = window.SCREEN_CONFIG || {};
  var opts = cfg.tracker || {};
  var mode = document.body.getAttribute("data-mode") || "starting";
  var SVG = "http://www.w3.org/2000/svg";
  var TEAL = "70,229,230", ORANGE = "232,114,44", VIOLET = "201,184,255";
  var COLOUR = { aircraft: ORANGE, vessel: TEAL, satellite: VIOLET };
  var WORD = { aircraft: "AIRCRAFT", vessel: "VESSEL", satellite: "SATELLITE" };
  var MONO = 'Consolas, "Cascadia Mono", monospace';
  var FOOT_Y = 1004;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function svg(viewBox, shapes) {
    var s = document.createElementNS(SVG, "svg");
    s.setAttribute("viewBox", viewBox);
    shapes.forEach(function (shape) {
      var n = document.createElementNS(SVG, shape[0]);
      for (var k in shape[1]) n.setAttribute(k, shape[1][k]);
      s.appendChild(n);
    });
    return s;
  }
  function youtubeIcon() {
    return svg("0 0 28 20", [
      ["rect", { width: 28, height: 20, rx: 5.6, fill: "#ff0000" }],
      ["path", { d: "M11.2 5.6v8.8l7.8-4.4z", fill: "#ffffff" }]
    ]);
  }

  // Icon shapes, nose pointing up, used both on the canvas and in the counters.
  var PLANE = "M0-13C1.6-13 2.2-10 2.2-7L2.2-3.5 13 3 13 5.6 2.2 2.4 1.8 8.4 5 11 5 12.8 0 11.4-5 12.8-5 11-1.8 8.4-2.2 2.4-13 5.6-13 3-2.2-3.5-2.2-7C-2.2-10-1.6-13 0-13Z";
  var HULL = "M0-12C3.6-8 5-4 5-1L5 11-5 11-5-1C-5-4-3.6-8 0-12Z";
  var SAT = "M-3.5-5h7v10h-7zM-14-3.5h8.5v7h-8.5zM5.5-3.5h8.5v7h-8.5zM-5.5-.8h2v1.6h-2zM3.5-.8h2v1.6h-2z";
  var SHAPE = { aircraft: PLANE, vessel: HULL, satellite: SAT };

  var frame = el("div");
  frame.id = "frame";
  var canvas = el("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  frame.appendChild(canvas);

  /* ---- left panel ---- */

  var panel = el("div", "panel");
  var who = el("div", "who");
  var pic = el("img", "pic");
  pic.src = opts.channelImage || "assets/broken-antenna.png";
  pic.alt = "";
  who.appendChild(pic);
  who.appendChild(el("div", "name", cfg.channelName || ""));
  var handle = el("div", "handle");
  handle.appendChild(youtubeIcon());
  handle.appendChild(el("span", "", cfg.channelHandle || ""));
  who.appendChild(handle);
  panel.appendChild(who);

  var title = null;
  if (mode !== "background") {
    var text = (cfg.screens && cfg.screens[mode]) || { title: "", sub: "" };
    title = el("h1", "", text.title || "");
    panel.appendChild(title);
    panel.appendChild(el("div", "sub", text.sub || ""));
  }

  var bottom = el("div", "bottom");
  var counters = el("div", "counters");
  var counts = {};
  [["aircraft", "AIRCRAFT"], ["vessel", "VESSELS"], ["satellite", "SATELLITES"]].forEach(function (c) {
    var box = el("div", "counter " + c[0]);
    var line = el("div", "line");
    line.appendChild(svg("-15 -15 30 30", [["path", { d: SHAPE[c[0]], fill: "currentColor" }]]));
    counts[c[0]] = el("span", "n", "0");
    line.appendChild(counts[c[0]]);
    box.appendChild(line);
    box.appendChild(el("div", "label", c[1]));
    counters.appendChild(box);
  });
  bottom.appendChild(counters);
  if (opts.simNote) bottom.appendChild(el("div", "note", opts.simNote));
  panel.appendChild(bottom);
  frame.appendChild(panel);

  /* ---- target card ---- */

  var card = el("div", "card");
  card.style.left = CARD.x + "px";
  card.style.top = CARD.y + "px";
  card.style.width = CARD.w + "px";
  var cardKind = el("div", "kind");
  var cardId = el("div", "id");
  var cardRows = el("div", "rows");
  var cells = [];
  for (var i = 0; i < 4; i++) {
    var r = el("div", "row");
    var k = el("span", "k"), v = el("span", "v");
    r.appendChild(k);
    r.appendChild(v);
    cardRows.appendChild(r);
    cells.push({ row: r, k: k, v: v });
  }
  card.appendChild(cardKind);
  card.appendChild(cardId);
  card.appendChild(cardRows);
  frame.appendChild(card);

  /* ---- footer ---- */

  var foot = el("div", "foot");
  var left = el("div", "left");
  left.appendChild(el("span", "by", opts.poweredBy || ""));
  var lockup = el("div", "lockup");
  var mark = el("img");
  mark.src = "assets/foxsdr-mark.png";
  mark.alt = "";
  var word = el("div", "word");
  word.appendChild(el("span", "", "Fox"));
  word.appendChild(el("span", "sdr", "SDR"));
  lockup.appendChild(mark);
  lockup.appendChild(word);
  left.appendChild(lockup);
  left.appendChild(el("span", "site", cfg.site || ""));
  foot.appendChild(left);
  foot.appendChild(el("div", "url", cfg.channelUrl || ""));
  frame.appendChild(foot);

  document.body.appendChild(frame);

  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    frame.style.transform = "scale(" + s + ")";
  }
  fit();
  window.addEventListener("resize", fit);

  // Keep the title to two lines at most, whatever wording config.js holds.
  function fitTitle() {
    if (!title) return;
    var size = 104;
    title.style.fontSize = size + "px";
    while (size > 48 && (title.offsetHeight > size * 2.3 || title.scrollWidth > title.clientWidth)) {
      size -= 4;
      title.style.fontSize = size + "px";
    }
  }
  fitTitle();
  if (document.fonts) document.fonts.ready.then(fitTitle);

  /* ---- map drawing ---- */

  var sim = createSim((Date.now() & 0xffffff) || 1);
  for (var n = 0; n < 900; n++) sim.step(0.1);     // 90 s of history before the first frame

  var ctx = canvas.getContext("2d");
  var PATHS = { aircraft: new Path2D(PLANE), vessel: new Path2D(HULL), satellite: new Path2D(SAT) };

  function trace(g, pts) {
    g.beginPath();
    pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
  }

  function drawStatic() {
    var layer = document.createElement("canvas");
    layer.width = 1920;
    layer.height = 1080;
    var g = layer.getContext("2d");
    var sea = g.createLinearGradient(0, 380, 0, 1080);
    sea.addColorStop(0, "#18222c");
    sea.addColorStop(1, "#121820");
    g.fillStyle = sea;
    g.fillRect(0, 0, 1920, 1080);

    var land = sim.map.coast.concat([[2040, -20], [-120, -20]]);
    function shore(pts, closed) {
      trace(g, pts);
      if (closed) g.closePath();
    }
    g.lineJoin = "round";
    // shallow water along every shore
    [[34, 0.035], [16, 0.06]].forEach(function (band) {
      g.strokeStyle = "rgba(110,150,180," + band[1] + ")";
      g.lineWidth = band[0];
      shore(sim.map.coast, false);
      g.stroke();
      sim.map.islands.forEach(function (isle) { shore(isle.points, true); g.stroke(); });
    });
    var ground = g.createLinearGradient(0, 0, 0, 540);
    ground.addColorStop(0, "#2a3439");
    ground.addColorStop(1, "#374446");
    g.fillStyle = ground;
    shore(land, true);
    g.fill();
    sim.map.islands.forEach(function (isle) { shore(isle.points, true); g.fillStyle = "#374446"; g.fill(); });

    g.strokeStyle = "rgba(255,255,255,0.045)";
    g.lineWidth = 1;
    g.beginPath();
    for (var x = 0.5; x <= 1920; x += 120) { g.moveTo(x, 0); g.lineTo(x, 1080); }
    for (var y = 60.5; y <= 1080; y += 120) { g.moveTo(0, y); g.lineTo(1920, y); }
    g.stroke();

    g.strokeStyle = "#6f8b98";
    g.lineWidth = 2;
    shore(sim.map.coast, false);
    g.stroke();
    sim.map.islands.forEach(function (isle) { shore(isle.points, true); g.stroke(); });

    g.strokeStyle = "rgba(" + TEAL + ",0.2)";
    g.lineWidth = 1.5;
    g.setLineDash([6, 9]);
    [130, 260, 390].forEach(function (rad) {
      g.beginPath();
      g.arc(STATION.x, STATION.y, rad, 0, Math.PI * 2);
      g.stroke();
    });
    return layer;
  }
  var back = drawStatic();

  function drawSweep(t) {
    var a = (t / 6) * Math.PI * 2;
    ctx.save();
    ctx.translate(STATION.x, STATION.y);
    for (var i = 0; i < 24; i++) {
      ctx.fillStyle = "rgba(" + TEAL + "," + (0.13 * (1 - i / 24)).toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 390, a - (i + 1) * 0.035, a - i * 0.035);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(" + TEAL + ",0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 390, Math.sin(a) * 390);
    ctx.stroke();
    ctx.restore();
  }

  function drawStation() {
    var x = STATION.x, y = STATION.y;
    ctx.fillStyle = "rgba(18,24,32,0.85)";
    ctx.strokeStyle = "rgb(" + TEAL + ")";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();            // mast
    ctx.moveTo(x - 6, y + 12);
    ctx.lineTo(x, y - 5);
    ctx.lineTo(x + 6, y + 12);
    ctx.stroke();
    ctx.beginPath();            // radio waves
    ctx.arc(x, y - 6, 6, -0.7, 0.7);
    ctx.moveTo(x - 4.6, y - 2.1);
    ctx.arc(x, y - 6, 6, Math.PI - 0.7, Math.PI + 0.7);
    ctx.stroke();
    ctx.fillStyle = "rgb(" + TEAL + ")";
    ctx.beginPath();
    ctx.arc(x, y - 6, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 16px " + MONO;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(opts.stationLabel || "", x, y + 27);
  }

  function age(t) {
    return Math.max(0, Math.min(1, (sim.time - t.born) / 2));
  }

  function drawTrail(t, rgb, strength, width) {
    var pts = t.trail.concat([[t.x, t.y]]);
    if (pts.length < 2) return;
    var parts = 4;
    ctx.lineWidth = width;
    for (var p = 0; p < parts; p++) {
      var a = Math.floor(p * (pts.length - 1) / parts);
      var b = Math.floor((p + 1) * (pts.length - 1) / parts);
      if (b <= a) continue;
      ctx.strokeStyle = "rgba(" + rgb + "," + (strength * (p + 1) / parts).toFixed(3) + ")";
      trace(ctx, pts.slice(a, b + 1));
      ctx.stroke();
    }
  }

  function drawIcon(t, scale) {
    ctx.save();
    ctx.globalAlpha = age(t);
    ctx.translate(t.x, t.y);
    if (t.kind !== "satellite") ctx.rotate(t.heading * Math.PI / 180);
    ctx.scale(scale, scale);
    ctx.strokeStyle = "rgba(10,14,20,0.7)";
    ctx.lineWidth = 3;
    ctx.stroke(PATHS[t.kind]);
    ctx.fillStyle = "rgb(" + COLOUR[t.kind] + ")";
    ctx.fill(PATHS[t.kind]);
    ctx.restore();
  }

  function drawSatelliteArea(t) {
    var rad = 230;
    ctx.fillStyle = "rgba(" + VIOLET + ",0.025)";
    ctx.strokeStyle = "rgba(" + VIOLET + ",0.15)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(t.x, t.y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    var r = t.heading * Math.PI / 180, dx = Math.sin(r), dy = -Math.cos(r);
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = "rgba(" + VIOLET + ",0.18)";
    ctx.beginPath();
    ctx.moveTo(t.x - dx * 2200, t.y - dy * 2200);
    ctx.lineTo(t.x + dx * 2200, t.y + dy * 2200);
    ctx.stroke();
    ctx.setLineDash([]);
    if (Math.hypot(t.x - STATION.x, t.y - STATION.y) < rad) {
      ctx.setLineDash([4, 10]);
      ctx.lineDashOffset = -(sim.time * 40) % 14;
      ctx.strokeStyle = "rgba(" + VIOLET + ",0.9)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(STATION.x, STATION.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }
  }

  /* ---- tags: pick the side of each target with the most room ---- */

  function overlap(a, b) {
    var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    var h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function tagLines(t) {
    if (t.kind === "aircraft") return [t.id, "FL" + ("00" + Math.round(t.alt / 100)).slice(-3) + " " + Math.round(t.speed * 16) + "kt"];
    if (t.kind === "vessel") return [t.id, (Math.round(t.speed * 25) / 10).toFixed(1) + " kt"];
    return [t.id, t.alt + " km"];
  }

  function drawTags(targets) {
    var locked = sim.lock.target;
    var solid = [
      { x: 0, y: 0, w: 640, h: 1080 },
      { x: 0, y: FOOT_Y, w: 1920, h: 1080 - FOOT_Y },
      { x: STATION.x - 24, y: STATION.y - 24, w: 48, h: 68 }
    ];
    if (locked) solid.push({ x: CARD.x - 8, y: CARD.y - 8, w: CARD.w + 16, h: CARD.h + 16 });
    targets.forEach(function (t) {
      var half = t === locked ? 30 : 14;
      solid.push({ x: t.x - half, y: t.y - half, w: half * 2, h: half * 2 });
    });
    var order = targets.slice().sort(function (a, b) { return (b === locked) - (a === locked); });
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    order.forEach(function (t) {
      if (t.x < 650 || t.y > FOOT_Y - 12 || t.y < 8 || t.x > 1912) return;
      if (locked && t.x > CARD.x && t.x < CARD.x + CARD.w && t.y < CARD.y + CARD.h) return;
      var lines = tagLines(t);
      ctx.font = "bold 16px " + MONO;
      var w = Math.ceil(Math.max(ctx.measureText(lines[0]).width, ctx.measureText(lines[1]).width)) + 12;
      var h = 40;
      var gap = t === locked ? 34 : 17;
      var spots = [
        [gap, -h + 2], [gap, 4], [-gap - w, -h + 2], [-gap - w, 4],
        [-w / 2, -gap - h], [-w / 2, gap]
      ];
      function box(i) { return { x: t.x + spots[i][0], y: t.y + spots[i][1], w: w, h: h }; }
      function cost(i) {
        var b = box(i), sum = 0;
        solid.forEach(function (s) { sum += overlap(b, s); });
        sum += (w * h - overlap(b, { x: 0, y: 0, w: 1920, h: 1080 })) * 4;
        return sum;
      }
      var best = t.spot === undefined ? 0 : t.spot, bestCost = cost(best);
      for (var i = 0; i < spots.length && bestCost > 0; i++) {
        var c = cost(i);
        if (c < bestCost) { best = i; bestCost = c; }
      }
      t.spot = best;
      // A tag that would sit on something else is left out, not piled on top.
      if (bestCost > (t === locked ? w * h : 90)) return;
      var b = box(best);
      solid.push(b);
      ctx.globalAlpha = age(t);
      ctx.fillStyle = "rgba(13,18,25,0.72)";
      ctx.fillRect(b.x, b.y, w, h);
      ctx.fillStyle = "rgb(" + COLOUR[t.kind] + ")";
      ctx.fillRect(best === 2 || best === 3 ? b.x + w - 2 : b.x, b.y, 2, h);
      ctx.fillText(lines[0], b.x + 7, b.y + 4);
      ctx.font = "15px " + MONO;
      ctx.fillStyle = "#c3cbd6";
      ctx.fillText(lines[1], b.x + 7, b.y + 22);
      ctx.globalAlpha = 1;
    });
  }

  function drawLock() {
    var lock = sim.lock, t = lock.target;
    if (!t) return;
    var rgb = COLOUR[t.kind];
    var settle = Math.min(1, (sim.time - lock.since) / 1.1);
    var half = 24 + (1 - settle) * 16 + Math.sin(sim.time * 3) * 1.5;
    ctx.strokeStyle = "rgba(" + rgb + ",0.4)";
    ctx.lineWidth = 1.5;
    var d = Math.hypot(lock.x - STATION.x, lock.y - STATION.y);
    if (d > 60) {
      var ux = (lock.x - STATION.x) / d, uy = (lock.y - STATION.y) / d;
      ctx.beginPath();
      ctx.moveTo(STATION.x + ux * 23, STATION.y + uy * 23);
      ctx.lineTo(lock.x - ux * half, lock.y - uy * half);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgb(" + rgb + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) {
      var x = lock.x + s[0] * half, y = lock.y + s[1] * half;
      ctx.moveTo(x - s[0] * 11, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y - s[1] * 11);
    });
    ctx.stroke();
  }

  var frames = 0;

  function draw() {
    ctx.drawImage(back, 0, 0);
    drawSweep(sim.time);
    sim.satellites.forEach(drawSatelliteArea);
    sim.vessels.forEach(function (t) { drawTrail(t, "190,235,240", 0.5 * age(t), 3); });
    sim.aircraft.forEach(function (t) { drawTrail(t, ORANGE, 0.6 * age(t), 2); });
    drawStation();
    sim.vessels.forEach(function (t) { drawIcon(t, 1.05); });
    sim.aircraft.forEach(function (t) { drawIcon(t, 1.1); });
    sim.satellites.forEach(function (t) { drawIcon(t, 1.2); });
    drawLock();
    drawTags(sim.satellites.concat(sim.aircraft, sim.vessels));
    frames++;
  }

  function put(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }

  function showCard() {
    var t = sim.lock.target;
    card.style.visibility = t ? "visible" : "hidden";
    if (!t) return;
    var data = sim.readout(t);
    card.style.borderColor = "rgba(" + COLOUR[t.kind] + ",0.75)";
    card.style.color = "rgb(" + COLOUR[t.kind] + ")";
    put(cardKind, WORD[t.kind]);
    put(cardId, data.id);
    cells.forEach(function (c, i) {
      var row = data.rows[i];
      c.row.style.visibility = row ? "visible" : "hidden";
      put(c.k, row ? row.label : "");
      put(c.v, row ? row.text : "");
    });
  }

  var reported = -1;
  // The counters show only what can be seen: not a target still off the edge,
  // behind the footer or behind the target card.
  function seen(t) {
    if (t.x < 0 || t.x > 1920 || t.y < 0 || t.y > FOOT_Y) return false;
    return !(sim.lock.target && t.x > CARD.x && t.x < CARD.x + CARD.w && t.y > CARD.y && t.y < CARD.y + CARD.h);
  }
  function report() {
    var air = sim.aircraft.filter(seen).length;
    var sea = sim.vessels.filter(seen).length;
    var space = sim.satellites.filter(seen).length;
    put(counts.aircraft, String(air));
    put(counts.vessel, String(sea));
    put(counts.satellite, String(space));
    if (Math.floor(sim.time) !== reported) {
      reported = Math.floor(sim.time);
      canvas.setAttribute("data-frames", frames);
      canvas.setAttribute("data-aircraft", air);
      canvas.setAttribute("data-vessels", sea);
      canvas.setAttribute("data-satellites", space);
    }
  }

  draw();
  showCard();
  report();

  var last = performance.now();
  var cardAt = 0;
  function tick(now) {
    var passed = now - last;
    if (passed >= 31) {                  // about 30 frames a second is plenty
      last = now;
      var was = sim.lock.target;
      sim.step(passed / 1000);
      draw();
      if (was !== sim.lock.target || now - cardAt >= 250) {
        cardAt = now;
        showCard();
      }
      report();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
