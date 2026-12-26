// Builds one FoxSDR OBS screen from <body data-mode="..."> and config.js.
// Modes: starting, brb, ending (full screens) and overlay (transparent bar).
(function () {
  "use strict";

  var cfg = window.SCREEN_CONFIG || {};
  var mode = document.body.getAttribute("data-mode") || "starting";
  var SVG = "http://www.w3.org/2000/svg";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function lockup() {
    var box = el("div", "lockup");
    var img = el("img");
    img.src = "assets/foxsdr-mark.png";
    img.alt = "";
    var word = el("div", "word");
    word.appendChild(el("span", "", "Fox"));
    word.appendChild(el("span", "sdr", "SDR"));
    box.appendChild(img);
    box.appendChild(word);
    return box;
  }

  function youtubeIcon() {
    var svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 28 20");
    var plate = document.createElementNS(SVG, "rect");
    plate.setAttribute("width", "28");
    plate.setAttribute("height", "20");
    plate.setAttribute("rx", "5.6");
    plate.setAttribute("fill", "#ff0000");
    var play = document.createElementNS(SVG, "path");
    play.setAttribute("d", "M11.2 5.6v8.8l7.8-4.4z");
    play.setAttribute("fill", "#ffffff");
    svg.appendChild(plate);
    svg.appendChild(play);
    return svg;
  }

  function partner() {
    var box = el("div", "partner");
    var who = el("div", "who");
    var handle = el("div", "handle");
    who.appendChild(el("div", "name", cfg.channelName || ""));
    if (cfg.channelImage) {
      // Channel picture in front, with a small YouTube icon beside the handle.
      var pic = el("img", "pic");
      pic.src = cfg.channelImage;
      pic.alt = "";
      box.appendChild(pic);
      handle.appendChild(youtubeIcon());
    } else {
      box.appendChild(youtubeIcon());
    }
    handle.appendChild(el("span", "", cfg.channelHandle || ""));
    who.appendChild(handle);
    box.appendChild(who);
    return box;
  }

  var frame = el("div");
  frame.id = "frame";

  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    frame.style.transform = "scale(" + s + ")";
  }

  if (mode === "overlay") {
    frame.className = "overlay";
    var bar = el("div", "bar");
    var left = el("div", "left");
    left.appendChild(lockup());
    left.appendChild(el("div", "site", cfg.site || ""));
    bar.appendChild(left);
    bar.appendChild(el("div", "mid", cfg.overlayText || ""));
    bar.appendChild(partner());
    frame.appendChild(bar);
  } else {
    frame.className = "full";
    var text = (cfg.screens && cfg.screens[mode]) || { title: "", sub: "" };
    var stage = el("div", "stage");
    var brands = el("div", "brands");
    brands.appendChild(lockup());
    brands.appendChild(el("div", "times", "\u00d7"));
    brands.appendChild(partner());
    stage.appendChild(brands);
    stage.appendChild(el("h1", "", text.title || ""));
    stage.appendChild(el("div", "sub", text.sub || ""));
    frame.appendChild(stage);

    var canvas = el("canvas");
    canvas.width = 1920;
    canvas.height = 290;
    frame.appendChild(canvas);

    var foot = el("div", "foot");
    foot.appendChild(el("div", "left", cfg.site || ""));
    foot.appendChild(el("div", "right", cfg.channelUrl || ""));
    frame.appendChild(foot);

    spectrum(canvas);
  }

  document.body.appendChild(frame);
  fit();
  window.addEventListener("resize", fit);

  // A made-up band: a noise floor, a few steady carriers and some that key on
  // and off like voice channels. Spectrum trace on top, waterfall underneath.
  function spectrum(canvas) {
    var ctx = canvas.getContext("2d");
    var W = canvas.width;
    var TRACE_H = 112;                 // trace area height
    var RULE_Y = TRACE_H + 6;          // tick ruler
    var FALL_Y = TRACE_H + 18;         // waterfall top
    var FALL_H = canvas.height - FALL_Y;
    var N = 480;                       // bins across
    var ROW_MS = 55;                   // one waterfall row per this many ms

    var fall = document.createElement("canvas");
    fall.width = N;
    fall.height = FALL_H;
    var fctx = fall.getContext("2d");
    fctx.fillStyle = "#1b1f26";
    fctx.fillRect(0, 0, N, FALL_H);
    var rowImg = fctx.createImageData(N, 1);

    var carriers = [
      { x: 0.11, w: 0.0035, a: 0.62, keyed: true },
      { x: 0.19, w: 0.0030, a: 0.40, keyed: false },
      { x: 0.27, w: 0.0140, a: 0.50, keyed: false, flat: true },
      { x: 0.38, w: 0.0035, a: 0.78, keyed: true },
      { x: 0.46, w: 0.0030, a: 0.34, keyed: true },
      { x: 0.55, w: 0.0040, a: 0.88, keyed: true },
      { x: 0.63, w: 0.0030, a: 0.46, keyed: false },
      { x: 0.72, w: 0.0170, a: 0.56, keyed: false, flat: true },
      { x: 0.81, w: 0.0035, a: 0.70, keyed: true },
      { x: 0.90, w: 0.0030, a: 0.42, keyed: true }
    ];
    carriers.forEach(function (c, i) {
      c.on = !c.keyed || i % 2 === 0;
      c.until = 0;
      c.phase = i * 1.7;
    });

    var levels = new Float32Array(N);
    var shown = new Float32Array(N);

    function sample(t) {
      var i, k, c, u, d, g, amp;
      for (k = 0; k < carriers.length; k++) {
        c = carriers[k];
        if (c.keyed && t >= c.until) {
          c.on = !c.on;
          c.until = t + (c.on ? 1.2 + Math.random() * 4.5 : 1.5 + Math.random() * 7);
        }
      }
      for (i = 0; i < N; i++) {
        u = i / (N - 1);
        g = 0.07 + Math.random() * 0.07;
        for (k = 0; k < carriers.length; k++) {
          c = carriers[k];
          if (!c.on) continue;
          d = (u - c.x) / c.w;
          amp = c.a * (0.86 + 0.14 * Math.sin(t * 2.3 + c.phase));
          g += amp * Math.exp(c.flat ? -Math.pow(d, 4) : -d * d) * (c.flat ? 0.75 + Math.random() * 0.25 : 1);
        }
        levels[i] = g > 1 ? 1 : g;
      }
    }

    // level 0..1 to waterfall colour: background, dull rust, brand orange, pale peak
    var stops = [
      [0.00, 27, 31, 38],
      [0.16, 34, 36, 42],
      [0.40, 96, 50, 30],
      [0.70, 232, 114, 44],
      [1.00, 255, 214, 164]
    ];
    function colour(v, out, o) {
      var s = 1;
      while (s < stops.length - 1 && v > stops[s][0]) s++;
      var a = stops[s - 1], b = stops[s];
      var f = (v - a[0]) / (b[0] - a[0]);
      f = f < 0 ? 0 : f > 1 ? 1 : f;
      out[o] = a[1] + (b[1] - a[1]) * f;
      out[o + 1] = a[2] + (b[2] - a[2]) * f;
      out[o + 2] = a[3] + (b[3] - a[3]) * f;
      out[o + 3] = 255;
    }

    function pushRow(t) {
      sample(t);
      fctx.drawImage(fall, 0, 1);
      for (var i = 0; i < N; i++) colour(levels[i], rowImg.data, i * 4);
      fctx.putImageData(rowImg, 0, 0);
      for (var j = 0; j < N; j++) shown[j] += (levels[j] - shown[j]) * 0.45;
      rows++;
      canvas.setAttribute("data-rows", rows);   // rows drawn so far, for checking the animation runs
    }
    var rows = 0;

    function draw() {
      var i, x, y;
      ctx.clearRect(0, 0, W, canvas.height);

      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (i = 1; i <= 3; i++) {
        y = Math.round(TRACE_H * i / 4) + 0.5;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      ctx.beginPath();
      for (i = 0; i < N; i++) {
        x = i * W / (N - 1);
        y = TRACE_H - 4 - shown[i] * (TRACE_H - 12);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#e8722c";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.lineTo(W, TRACE_H);
      ctx.lineTo(0, TRACE_H);
      ctx.closePath();
      var grad = ctx.createLinearGradient(0, 0, 0, TRACE_H);
      grad.addColorStop(0, "rgba(232,114,44,0.34)");
      grad.addColorStop(1, "rgba(232,114,44,0.03)");
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.fillStyle = "#4a5262";
      for (x = 0; x <= W; x += 48) {
        var major = (x / 48) % 5 === 0;
        ctx.fillRect(x, RULE_Y, 2, major ? 10 : 5);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fall, 0, 0, N, FALL_H, 0, FALL_Y, W, FALL_H);
    }

    // Fill the waterfall before the first frame so the screen never opens empty.
    var simT = 0;
    for (var r = 0; r < FALL_H; r++) { simT += ROW_MS / 1000; pushRow(simT); }
    draw();

    var last = performance.now();
    var owed = 0;
    function tick(now) {
      owed += Math.min(now - last, 500);
      last = now;
      var pushed = false;
      while (owed >= ROW_MS) {
        owed -= ROW_MS;
        simT += ROW_MS / 1000;
        pushRow(simT);
        pushed = true;
      }
      if (pushed) draw();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
