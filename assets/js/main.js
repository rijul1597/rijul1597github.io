/* Rijul Gupta — portfolio interactions. No dependencies. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Theme ---------- */
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  $$(".theme-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      btn.setAttribute("aria-label", next === "dark" ? "Switch to light theme" : "Switch to dark theme");
      window.dispatchEvent(new Event("themechange"));
    });
  });

  /* ---------- Mobile menu ---------- */
  var menuBtn = $(".menu-toggle");
  if (menuBtn) {
    var closeMenu = function () { root.classList.remove("nav-open"); menuBtn.setAttribute("aria-expanded", "false"); };
    menuBtn.addEventListener("click", function () {
      var open = root.classList.toggle("nav-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".nav-links a").forEach(function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    window.addEventListener("resize", function () { if (window.innerWidth > 860) closeMenu(); });
  }

  /* ---------- Nav state + progress bar ---------- */
  var nav = $(".nav");
  var bar = $(".progress span");
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 12);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- Active section in nav / TOC ---------- */
  function spy(linkSelector) {
    var links = $$(linkSelector).filter(function (a) { return (a.getAttribute("href") || "").indexOf("#") !== -1; });
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute("href").split("#")[1];
      var el = id && document.getElementById(id);
      if (el) { (map[id] = map[id] || []).push(a); }
    });
    var ids = Object.keys(map);
    if (!ids.length || !("IntersectionObserver" in window)) return;
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var active = ids.filter(function (id) { return visible[id]; })[0];
      links.forEach(function (a) { a.classList.remove("active"); });
      if (active) map[active].forEach(function (a) { a.classList.add("active"); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ids.forEach(function (id) { io.observe(document.getElementById(id)); });
  }
  spy(".nav-links a");
  spy(".toc a");

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); rio.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { rio.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Count-up numbers ---------- */
  var counters = $$("[data-count]");
  function runCount(el) {
    var end = parseFloat(el.getAttribute("data-count"));
    var dec = (el.getAttribute("data-count").split(".")[1] || "").length;
    if (reduceMotion) { el.textContent = end.toFixed(dec); return; }
    var start = performance.now(), dur = 1600;
    (function step(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = (end * eased).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }
  if (counters.length) {
    if ("IntersectionObserver" in window) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); }
        });
      }, { threshold: 0.6 });
      counters.forEach(function (c) { cio.observe(c); });
    } else counters.forEach(runCount);
  }

  /* ---------- Rotating word ---------- */
  var rot = $(".rotator .word");
  if (rot) {
    var words = (rot.parentNode.getAttribute("data-words") || "").split("|").filter(Boolean);
    if (words.length > 1 && !reduceMotion) {
      var wi = 0, ci = words[0].length, deleting = true;
      var tick = function () {
        var w = words[wi];
        if (deleting) {
          ci--;
          rot.textContent = w.slice(0, ci);
          if (ci === 0) { deleting = false; wi = (wi + 1) % words.length; return setTimeout(tick, 320); }
          return setTimeout(tick, 45);
        }
        w = words[wi];
        ci++;
        rot.textContent = w.slice(0, ci);
        if (ci === w.length) { deleting = true; return setTimeout(tick, 2200); }
        setTimeout(tick, 85);
      };
      setTimeout(tick, 2600);
    }
  }

  /* ---------- Experience tabs ---------- */
  var tabs = $$(".tab");
  var indicator = $(".tab-indicator");
  function placeIndicator(tab) {
    if (!indicator || !tab) return;
    indicator.style.width = tab.offsetWidth + "px";
    indicator.style.transform = "translateX(" + (tab.offsetLeft - 4) + "px)";
  }
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) {
        if (on) { panel.hidden = false; panel.classList.remove("entering"); void panel.offsetWidth; panel.classList.add("entering"); }
        else panel.hidden = true;
      }
    });
    var kicker = $("#exp-kicker"), title = $("#exp-title");
    if (kicker) kicker.textContent = tab.getAttribute("data-kicker");
    if (title) title.textContent = tab.getAttribute("data-title");
    placeIndicator(tab);
    if (focus) tab.focus();
  }
  if (tabs.length) {
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { selectTab(t); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          var n = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
          selectTab(n, true);
        }
      });
    });
    var placeSelected = function () { placeIndicator($('.tab[aria-selected="true"]')); };
    placeSelected();
    window.addEventListener("resize", placeSelected);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeSelected);
  }

  /* ---------- Project filters ---------- */
  var filters = $$(".filter");
  var projects = $$(".project");
  filters.forEach(function (f) {
    var key = f.getAttribute("data-filter");
    var n = key === "all" ? projects.length : projects.filter(function (p) { return (p.getAttribute("data-tags") || "").split(" ").indexOf(key) !== -1; }).length;
    var c = f.querySelector(".count");
    if (c) c.textContent = n;
    f.addEventListener("click", function () {
      filters.forEach(function (x) { x.setAttribute("aria-pressed", x === f ? "true" : "false"); });
      projects.forEach(function (p, idx) {
        var show = key === "all" || (p.getAttribute("data-tags") || "").split(" ").indexOf(key) !== -1;
        p.classList.toggle("is-hidden", !show);
        p.classList.remove("pop");
        if (show) { void p.offsetWidth; p.style.animationDelay = (idx * 0.05) + "s"; p.classList.add("pop"); p.querySelectorAll(".reveal").forEach(function (r) { r.classList.add("in"); }); }
      });
    });
  });

  /* ---------- Card spotlight + portrait tilt ---------- */
  if (window.matchMedia("(hover: hover)").matches && !reduceMotion) {
    $$(".card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--sx", (e.clientX - r.left) + "px");
        card.style.setProperty("--sy", (e.clientY - r.top) + "px");
      });
    });
    var portrait = $(".portrait");
    if (portrait) {
      portrait.addEventListener("pointermove", function (e) {
        var r = portrait.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        portrait.style.transform = "rotateY(" + ((px - 0.5) * 10) + "deg) rotateX(" + ((0.5 - py) * 10) + "deg)";
        portrait.style.setProperty("--mx", px * 100 + "%");
        portrait.style.setProperty("--my", py * 100 + "%");
      });
      portrait.addEventListener("pointerleave", function () { portrait.style.transform = ""; });
    }
  }

  /* ---------- Copy email ---------- */
  var toast = $(".toast");
  var toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2200);
  }
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var done = function () {
        showToast("Email copied to clipboard");
        var label = btn.querySelector(".label");
        if (label) { label.textContent = "Copied!"; setTimeout(function () { label.textContent = "Copy"; }, 2000); }
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, function () { window.location.href = "mailto:" + text; });
      } else {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "absolute"; ta.style.left = "-9999px";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { window.location.href = "mailto:" + text; }
        document.body.removeChild(ta);
      }
    });
  });

  /* ---------- Lightbox (case studies) ---------- */
  var zooms = $$(".zoom");
  if (zooms.length) {
    var lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Enlarged figure");
    lb.innerHTML = '<button class="close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("figcaption"), lbClose = lb.querySelector(".close");
    var lastFocus = null;
    var close = function () { lb.classList.remove("open"); document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); };
    zooms.forEach(function (z) {
      z.addEventListener("click", function () {
        var img = z.querySelector("img");
        lastFocus = z;
        lbImg.src = img.currentSrc || img.src;
        lbImg.alt = img.alt;
        var cap = z.closest("figure") && z.closest("figure").querySelector("figcaption");
        lbCap.textContent = cap ? cap.textContent : img.alt;
        lb.classList.add("open");
        document.body.style.overflow = "hidden";
        lbClose.focus();
      });
    });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.closest(".close")) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && lb.classList.contains("open")) close(); });
  }

  /* ---------- Year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Hero canvas: a field of data points riding a wave ---------- */
  var canvas = $(".hero-canvas");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, cols = 0, rows = 0, gap = 26;
    var mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    var running = true, raf = 0, t0 = performance.now();
    var colors = {};

    var readColors = function () {
      var cs = getComputedStyle(root);
      colors.dot = cs.getPropertyValue("--muted").trim() || "#888";
      colors.accent = cs.getPropertyValue("--accent").trim() || "#f05";
      colors.teal = cs.getPropertyValue("--teal").trim() || "#0aa";
    };
    var resize = function () {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = W < 600 ? 22 : 26;
      cols = Math.ceil(W / gap) + 2; rows = Math.ceil(H / gap) + 2;
    };
    var hexToRgb = function (c) {
      if (c.charAt(0) === "#") {
        var h = c.slice(1); if (h.length === 3) h = h.replace(/./g, "$&$&");
        var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      var m = c.match(/\d+/g); return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
    };

    var draw = function (now) {
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      var dot = hexToRgb(colors.dot), acc = hexToRgb(colors.accent), teal = hexToRgb(colors.teal);
      var startX = W * 0.28;
      for (var i = 0; i < cols; i++) {
        var x = i * gap;
        var fadeX = Math.max(0, Math.min(1, (x - startX) / (W * 0.35)));
        if (fadeX <= 0) continue;
        for (var j = 0; j < rows; j++) {
          var y0 = j * gap;
          var wave = Math.sin(i * 0.22 + t * 0.9) * Math.cos(j * 0.18 - t * 0.6);
          var y = y0 + wave * 9;
          var dx = x - mouse.x, dy = y - mouse.y;
          var d2 = dx * dx + dy * dy;
          var near = Math.max(0, 1 - d2 / (150 * 150));
          if (near > 0) { var d = Math.sqrt(d2) || 1; x += (dx / d) * near * 14; y += (dy / d) * near * 14; }
          var lift = (wave + 1) / 2;
          var r = 0.8 + lift * 1.5 + near * 2.2;
          var c = dot, a = (0.12 + lift * 0.32) * fadeX;
          if (near > 0.05) { c = acc; a = Math.min(1, a + near * 0.75); }
          else if (lift > 0.92) { c = teal; a = 0.55 * fadeX; }
          ctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")";
          ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
          x = i * gap;
        }
      }
      if (running && !reduceMotion) raf = requestAnimationFrame(draw);
    };

    readColors(); resize();
    window.addEventListener("resize", function () { resize(); if (reduceMotion) draw(performance.now()); });
    window.addEventListener("themechange", function () { readColors(); if (reduceMotion) draw(performance.now()); });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { readColors(); });
    var hero = canvas.parentNode;
    hero.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top;
    });
    hero.addEventListener("pointerleave", function () { mouse.tx = -9999; mouse.ty = -9999; });

    if (reduceMotion) { draw(performance.now()); }
    else {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) {
          running = en[0].isIntersecting && !document.hidden;
          cancelAnimationFrame(raf);
          if (running) raf = requestAnimationFrame(draw);
        }).observe(canvas);
      }
      document.addEventListener("visibilitychange", function () {
        running = !document.hidden;
        cancelAnimationFrame(raf);
        if (running) raf = requestAnimationFrame(draw);
      });
      raf = requestAnimationFrame(draw);
    }
  }
})();
