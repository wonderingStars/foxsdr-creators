// The logic of the Broken Antenna screens, with no page code in it, so that it
// can be tested with "node --test broken-antenna/test/".
(function () {
  "use strict";

  /* ---------- backdrop: decoration only, not live data ---------- */

  var MAX_DT = 0.25;
  var PLANES = 7;
  var TRAIL_EVERY = 0.5;     // seconds between contrail points
  var TRAIL_CAP = 36;        // about 18 s of contrail
  var W = 1920, H = 1080;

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

  function createSim(seed) {
    var rand = mulberry32(seed === undefined ? 1 : seed);
    function between(a, b) { return a + rand() * (b - a); }

    var sim = { time: 0, planes: [], ghosts: [], trailCap: TRAIL_CAP };

    // A straight track that crosses the frame from one side to another.
    function track() {
      var side = Math.floor(rand() * 4);
      var from, to;
      if (side === 0) { from = [-70, between(60, 940)]; to = [W + 70, between(60, 940)]; }
      else if (side === 1) { from = [W + 70, between(60, 940)]; to = [-70, between(60, 940)]; }
      else if (side === 2) { from = [between(150, 1770), H + 70]; to = [between(150, 1770), -70]; }
      else { from = [between(150, 1770), -70]; to = [between(150, 1770), H + 70]; }
      return { from: from, to: to };
    }

    // Of a few possible tracks, take the one that starts furthest from the others.
    function newPlane(along) {
      var best = null, bestGap = -1;
      for (var i = 0; i < 14; i++) {
        var tr = track();
        var f = along === undefined ? 0 : along;
        var x = tr.from[0] + (tr.to[0] - tr.from[0]) * f;
        var y = tr.from[1] + (tr.to[1] - tr.from[1]) * f;
        var gap = sim.planes.reduce(function (m, p) { return Math.min(m, Math.hypot(p.x - x, p.y - y)); }, 1e9);
        if (gap > bestGap) { bestGap = gap; best = { tr: tr, x: x, y: y }; }
      }
      var size = between(0.55, 1.25);                 // bigger looks nearer and flies faster
      var speed = 24 + size * 26;
      var dx = best.tr.to[0] - best.tr.from[0], dy = best.tr.to[1] - best.tr.from[1];
      var d = Math.hypot(dx, dy);
      var p = { x: best.x, y: best.y, vx: dx / d * speed, vy: dy / d * speed, size: size, trail: [], trailFor: 0 };
      if (along !== undefined) {                      // already under way: give it its contrail
        for (var k = TRAIL_CAP; k > 0; k--) {
          var back = k * TRAIL_EVERY;
          p.trail.push([p.x - p.vx * back, p.y - p.vy * back]);
        }
      }
      return p;
    }

    function gone(p) {
      return (p.x < -80 && p.vx <= 0) || (p.x > W + 80 && p.vx >= 0) ||
             (p.y < -80 && p.vy <= 0) || (p.y > H + 80 && p.vy >= 0);
    }

    sim.step = function (dt) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, MAX_DT);
      sim.time += dt;

      // Contrails left behind by planes that have flown off shrink away.
      sim.ghosts.forEach(function (g) {
        g.age += dt;
        while (g.age >= TRAIL_EVERY && g.trail.length) { g.age -= TRAIL_EVERY; g.trail.shift(); }
      });
      sim.ghosts = sim.ghosts.filter(function (g) { return g.trail.length > 1; });

      for (var i = sim.planes.length - 1; i >= 0; i--) {
        var p = sim.planes[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.trailFor += dt;
        if (p.trailFor >= TRAIL_EVERY) {
          p.trailFor -= TRAIL_EVERY;
          p.trail.push([p.x, p.y]);
          while (p.trail.length > TRAIL_CAP) p.trail.shift();
        }
        if (gone(p)) {
          sim.ghosts.push({ trail: p.trail, size: p.size, age: 0 });
          sim.planes.splice(i, 1);
          sim.planes.push(newPlane());                // respawn
        }
      }
    };

    for (var n = 0; n < PLANES; n++) sim.planes.push(newPlane(0.08 + 0.84 * ((n * 3) % PLANES) / (PLANES - 1)));
    return sim;
  }

  /* ---------- ticker ---------- */

  // How far the ticker has moved inside one loop, in pixels: 0 up to loopWidth.
  function tickerOffset(t, speed, loopWidth) {
    if (!(loopWidth > 0)) return 0;
    var v = (t * speed) % loopWidth;
    if (!isFinite(v)) return 0;
    if (v < 0) v += loopWidth;
    return v < loopWidth ? v : 0;
  }

  // How many copies of the loop must be side by side so that no gap ever shows.
  function tickerCopies(viewWidth, loopWidth) {
    return loopWidth > 0 ? Math.ceil(viewWidth / loopWidth) + 1 : 0;
  }

  /* ---------- lower third ---------- */

  // Is it showing at time t (seconds), and for how long has it been that way?
  function lowerThirdState(t, hideAfter, returnAfter) {
    t = t > 0 ? t : 0;
    if (!(hideAfter > 0)) return { visible: true, since: t };
    if (!(returnAfter > 0)) {
      return t < hideAfter ? { visible: true, since: t } : { visible: false, since: t - hideAfter };
    }
    var into = t % (hideAfter + returnAfter);
    return into < hideAfter ? { visible: true, since: into } : { visible: false, since: into - hideAfter };
  }

  /* ---------- stinger transition ---------- */

  var STINGER = { fps: 30, frames: 36, cutFrame: 18 };

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = clamp(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }

  // lead and tail are how far the front and back edges of the wipe have gone.
  function stingerState(f) {
    var last = STINGER.frames - 1;
    var logoIn = ease((f - 8) / 8);
    var logoOut = ease((f - 22) / 7);
    return {
      lead: ease(f / 13),
      tail: ease((f - 23) / (last - 23)),
      logoAlpha: clamp(logoIn - logoOut),
      logoScale: 0.82 + 0.18 * logoIn + 0.08 * logoOut
    };
  }

  var api = {
    createSim: createSim,
    tickerOffset: tickerOffset,
    tickerCopies: tickerCopies,
    lowerThirdState: lowerThirdState,
    stingerState: stingerState,
    STINGER: STINGER
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.BA_CORE = api;
})();
