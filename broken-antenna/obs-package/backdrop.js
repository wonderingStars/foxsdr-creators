// Draws the moving backdrop of the full screens: range rings, a slow radar sweep,
// faint airways and runways, planes with fading contrails. Decoration only:
// no words or numbers, so it can never be read as real flight data.
(function () {
  "use strict";

  var CX = 960, CY = 470;
  var RINGS = [220, 390, 560, 730, 900, 1070];
  var SWEEP_SECONDS = 9;
  var TEAL = "46,224,225";

  window.BA_BACKDROP = function (canvas, sim, shapes, still) {
    var ctx = canvas.getContext("2d");
    var plane = new Path2D(shapes.PLANE);

    function line(g, x0, y0, x1, y1) {
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }

    var back = document.createElement("canvas");
    back.width = 1920;
    back.height = 1080;
    (function (g) {
      g.strokeStyle = "rgba(" + TEAL + ",0.11)";
      g.lineWidth = 1.5;
      RINGS.forEach(function (r) { g.beginPath(); g.arc(CX, CY, r, 0, Math.PI * 2); g.stroke(); });
      g.strokeStyle = "rgba(" + TEAL + ",0.06)";
      for (var a = 0; a < 12; a++) {
        var r = a * Math.PI / 6;
        line(g, CX + Math.cos(r) * 220, CY + Math.sin(r) * 220, CX + Math.cos(r) * 1200, CY + Math.sin(r) * 1200);
      }
      // airways
      g.strokeStyle = "rgba(" + TEAL + ",0.12)";
      g.setLineDash([16, 14]);
      line(g, -20, 190, 700, -20);
      line(g, 1180, 1100, 1940, 520);
      line(g, -20, 640, 620, 1100);
      g.setLineDash([]);
      // two runways
      function runway(x, y, turn, len) {
        g.save();
        g.translate(x, y);
        g.rotate(turn);
        g.strokeStyle = "rgba(" + TEAL + ",0.2)";
        g.strokeRect(-len / 2, -13, len, 26);
        g.setLineDash([18, 14]);
        line(g, -len / 2 + 14, 0, len / 2 - 14, 0);
        g.restore();
      }
      runway(250, 850, -0.55, 300);
      runway(330, 900, -0.55, 250);
      runway(1650, 150, 0.45, 250);
    })(back.getContext("2d"));

    function sweep(t) {
      var a = (t / SWEEP_SECONDS) * Math.PI * 2;
      ctx.save();
      ctx.translate(CX, CY);
      for (var i = 0; i < 40; i++) {
        ctx.fillStyle = "rgba(" + TEAL + "," + (0.075 * (1 - i / 40)).toFixed(4) + ")";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 1070, a - (i + 1) * 0.02, a - i * 0.02);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(" + TEAL + ",0.28)";
      ctx.lineWidth = 2;
      line(ctx, 0, 0, Math.cos(a) * 1070, Math.sin(a) * 1070);
      ctx.restore();
    }

    function contrail(trail, size, head) {
      var pts = head ? trail.concat([head]) : trail;
      if (pts.length < 2) return;
      ctx.lineCap = "butt";
      for (var i = 1; i < pts.length; i++) {
        var f = i / (pts.length - 1);                  // 0 old end, 1 at the plane
        ctx.strokeStyle = "rgba(190,246,247," + (0.34 * f * (head ? 1 : pts.length / (sim.trailCap + 1))).toFixed(3) + ")";
        ctx.lineWidth = (1 + 3 * f) * size;
        line(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      }
    }

    var frames = 0;
    function draw() {
      ctx.clearRect(0, 0, 1920, 1080);
      ctx.drawImage(back, 0, 0);
      sweep(sim.time);
      sim.ghosts.forEach(function (g) { contrail(g.trail, g.size, null); });
      sim.planes.forEach(function (p) { contrail(p.trail, p.size, [p.x, p.y]); });
      sim.planes.forEach(function (p) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2);
        ctx.scale(p.size * 0.62, p.size * 0.62);
        ctx.fillStyle = "rgba(" + TEAL + "," + (0.3 + 0.35 * (p.size - 0.55) / 0.7).toFixed(2) + ")";
        ctx.fill(plane);
        ctx.restore();
      });
      frames++;
      canvas.setAttribute("data-frames", frames);
      canvas.setAttribute("data-planes", sim.planes.length);
    }

    // Run ahead before the first picture, so it never opens half empty.
    while (sim.time < 30) sim.step(0.1);
    draw();
    if (still) return;

    var last = performance.now();
    function tick(now) {
      var passed = now - last;
      if (passed >= 31) {                              // about 30 frames a second is plenty
        last = now;
        sim.step(passed / 1000);
        draw();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };
})();
