// Builds one Broken Antenna page from <body data-mode="..."> and config.js.
// Modes: starting, brb, ending, background, bar, corner, lower-third, ticker, frame.
// Adding ?still to the address draws one fixed picture (used for the PNG files).
(function () {
  "use strict";

  var cfg = window.BA_CONFIG || {};
  var core = window.BA_CORE;
  var shapes = window.BA_SHAPES;
  var mode = document.body.getAttribute("data-mode") || "starting";
  var still = /[?&]still\b/.test(location.search);
  var SVG = "http://www.w3.org/2000/svg";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function svg(viewBox, parts) {
    var s = document.createElementNS(SVG, "svg");
    s.setAttribute("viewBox", viewBox);
    parts.forEach(function (p) {
      var n = document.createElementNS(SVG, p[0]);
      Object.keys(p[1]).forEach(function (k) { n.setAttribute(k, p[1][k]); });
      s.appendChild(n);
    });
    return s;
  }

  function planeIcon(colour, turn) {
    return svg("-50 -50 100 100", [["path", { d: shapes.PLANE, fill: colour, transform: "rotate(" + turn + ")" }]]);
  }

  function youtubeIcon() {
    return svg("0 0 28 20", [
      ["rect", { width: 28, height: 20, rx: 5.6, fill: "#ff0000" }],
      ["path", { d: "M11.2 5.6v8.8l7.8-4.4z", fill: "#ffffff" }]
    ]);
  }

  function image(src, cls) {
    var n = el("img", cls);
    n.src = src;
    n.alt = "";
    return n;
  }

  function brand(cls) {
    var box = el("div", "brand" + (cls ? " " + cls : ""));
    box.appendChild(image("assets/logo-512.png", "logo"));
    var words = el("div");
    var name = el("div", "name", (cfg.nameFirst || "") + " ");
    name.appendChild(el("b", "", cfg.nameSecond || ""));
    words.appendChild(name);
    words.appendChild(el("div", "tag", cfg.tagline || ""));
    box.appendChild(words);
    return box;
  }

  function credit(withSite) {
    var box = el("div", "credit");
    box.appendChild(el("span", "with", cfg.receivedWith || ""));
    var lockup = el("div", "lockup");
    lockup.appendChild(image("assets/foxsdr-mark.png"));
    var word = el("div", "word");
    word.appendChild(el("span", "", "Fox"));
    word.appendChild(el("span", "sdr", "SDR"));
    lockup.appendChild(word);
    box.appendChild(lockup);
    if (withSite) box.appendChild(el("span", "site", cfg.site || ""));
    return box;
  }

  // Make text that is too wide for its place smaller, so nothing is cut off.
  function shrink(node, maxWidth) {
    var width = node.offsetWidth;
    if (width > maxWidth) {
      var size = parseFloat(getComputedStyle(node).fontSize);
      node.style.fontSize = Math.floor(size * maxWidth / width) + "px";
    }
  }

  var frame = el("div");
  frame.id = "frame";
  if (still) frame.className = "still";
  var ready = [];                       // run once the fonts are loaded

  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    frame.style.transform = "scale(" + s + ")";
  }

  var builders = {
    bar: function () {
      var bar = el("div", "bar");
      bar.appendChild(brand());
      bar.appendChild(el("div", "mid", cfg.barText || ""));
      bar.appendChild(credit(false));
      frame.appendChild(bar);
    },

    corner: function () {
      var places = ["top-left", "top-right", "bottom-left", "bottom-right"];
      var where = places.indexOf(cfg.cornerPosition) >= 0 ? cfg.cornerPosition : "top-right";
      frame.appendChild(brand("badge " + where + (cfg.cornerBacking === false ? "" : " backed")));
    },

    "lower-third": function () {
      var opts = cfg.lowerThird || {};
      var box = el("div", "third");
      var accent = el("div", "accent");
      accent.appendChild(planeIcon("#071a21", 45));
      var words = el("div", "words");
      words.appendChild(el("div", "title", opts.title || ""));
      words.appendChild(el("div", "line", opts.sub || ""));
      box.appendChild(accent);
      box.appendChild(words);
      frame.appendChild(box);
      if (still) { box.classList.add("in"); return; }
      var start = null;
      ready.push(function () {
        function tick(now) {
          if (start === null) start = now;
          var state = core.lowerThirdState((now - start) / 1000, Number(opts.hideAfterSeconds), Number(opts.returnAfterSeconds));
          // the short wait lets the first slide-in be seen
          box.classList.toggle("in", state.visible && now - start > 150);
          box.setAttribute("data-visible", state.visible);
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    },

    ticker: function () {
      var opts = cfg.ticker || {};
      var messages = (opts.messages || []).filter(Boolean);
      var bar = el("div", "ticker");
      var view = el("div", "window");
      var run = el("div", "run");
      var loop = el("div", "loop");
      messages.forEach(function (m) {
        var item = el("div", "item");
        item.appendChild(planeIcon("#2ee0e1", 90));
        item.appendChild(el("span", "", m));
        loop.appendChild(item);
      });
      run.appendChild(loop);
      view.appendChild(run);
      bar.appendChild(view);
      frame.appendChild(bar);
      ready.push(function () {
        var width = loop.getBoundingClientRect().width / (frame.getBoundingClientRect().width / 1920);
        if (still) {                      // a still shows each message once, in the middle
          run.style.marginLeft = Math.max(0, (1920 - width) / 2) + "px";
          bar.setAttribute("data-loop-width", Math.round(width));
          return;
        }
        var copies = core.tickerCopies(1920, width);
        for (var i = 1; i < copies; i++) run.appendChild(loop.cloneNode(true));
        bar.setAttribute("data-loop-width", Math.round(width));
        var start = null;
        function tick(now) {
          if (start === null) start = now;
          var x = core.tickerOffset((now - start) / 1000, Number(opts.pixelsPerSecond), width);
          run.style.transform = "translate3d(" + -x + "px,0,0)";
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    },

    frame: function () {
      frame.appendChild(el("div", "edge"));
      ["tl", "tr", "bl", "br"].forEach(function (c) { frame.appendChild(el("div", "corner " + c)); });
    }
  };

  function fullScreen() {
    var text = (cfg.screens && cfg.screens[mode]) || null;
    frame.className += " full";
    var canvas = el("canvas");
    canvas.width = 1920;
    canvas.height = 1080;
    frame.appendChild(canvas);
    frame.appendChild(el("div", "veil"));

    var stage = el("div", "stage" + (text ? "" : " plain"));
    stage.appendChild(brand());
    var title = null, sub = null;
    if (text) {
      title = el("h1", "", text.title || "");
      sub = el("div", "sub", text.sub || "");
      stage.appendChild(title);
      stage.appendChild(sub);
      ready.push(function () { shrink(title, 1760); shrink(sub, 1700); });
    }
    frame.appendChild(stage);

    var foot = el("div", "foot");
    foot.appendChild(credit(true));
    var yt = el("div", "yt");
    yt.appendChild(youtubeIcon());
    yt.appendChild(el("span", "", cfg.channelUrl || ""));
    foot.appendChild(yt);
    frame.appendChild(foot);

    window.BA_BACKDROP(canvas, core.createSim((cfg.backdrop || {}).seed), shapes, still);
  }

  document.body.appendChild(frame);
  if (builders[mode]) builders[mode](); else fullScreen();
  fit();
  window.addEventListener("resize", fit);
  document.fonts.ready.then(function () { ready.forEach(function (f) { f(); }); });
})();
