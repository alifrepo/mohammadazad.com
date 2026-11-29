/*!
 * Light / Dark theme switch
 * - Dark is the default theme;
 *   light is used only after the visitor picks it (and confirms the notice), and only for this visit
 *   (sessionStorage "ma-theme"): every new visit starts dark again.
 * - The <head> of each page sets data-theme early (before paint) so there is no flash.
 * - The toggle shows a sun icon in dark mode and a moon icon in light mode, with a tooltip.
 */
(function () {
  var KEY = "ma-theme";
  var root = document.documentElement;

  function getTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function save(theme) {
    try { sessionStorage.setItem(KEY, theme); } catch (e) {}
    try { localStorage.removeItem(KEY); } catch (e) {} // older versions kept the choice for good
  }

  function updateButtons(theme) {
    var isDark = theme === "dark";
    var label = isDark ? "Switch to light mode" : "Switch to dark mode";
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      var icon = btn.querySelector("[data-theme-icon]");
      if (icon) icon.className = (isDark ? "bi bi-sun" : "bi bi-moon-stars") + " al-fs-12";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-pressed", String(!isDark));
      var tipEl = btn.querySelector('[data-bs-toggle="tooltip"]') || btn;
      tipEl.setAttribute("title", label);
      tipEl.setAttribute("data-bs-original-title", label);
      if (window.bootstrap && bootstrap.Tooltip) {
        var tip = bootstrap.Tooltip.getInstance(tipEl);
        var wasOpen = !!(tip && tip.tip && tip.tip.classList.contains("show"));
        if (tip) tip.dispose();
        tip = new bootstrap.Tooltip(tipEl, { title: label });
        if (wasOpen) tip.show();
      }
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isDark ? "#000e23" : "#f5fffb");
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    updateButtons(theme);
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
  }

  document.addEventListener("DOMContentLoaded", function () {
    updateButtons(getTheme());
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = getTheme() === "dark" ? "light" : "dark";
        if (next === "light") { confirmLight(btn); return; }
        switchTo(next);
      });
    });
  });

  function switchTo(next) {
        root.classList.add("theme-switching");
        applyTheme(next);
        save(next);
        void root.offsetHeight; // apply the new colours in one go, with transitions off
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { root.classList.remove("theme-switching"); });
        });
  }


  // Notice when switching to light: the site is designed dark-first. Built with the page's own colours
  // (--bs-primary / --bs-body-bg) and Alfuix clip shapes, so it matches every page. "Stay on dark", the
  // backdrop or Esc keep dark; "Switch to light" changes the theme
  var modal = null;
  function confirmLight(opener) {
    if (!modal) {
      var css = document.createElement("style");
      css.textContent =
        ".tm-modal{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .25s ease}" +
        ".tm-modal.is-open{opacity:1}" +
        // Animated border = the Alfuix al-border ::after ring (its own clip-path follows the cut corners, like
        // the home-page tabs, so it never clips). Only its fill is animated: a bright head sweeps round an
        // otherwise-transparent ring, so there is no static border line, just the moving highlight.
        ".tm-box{position:relative;width:min(440px,100%);padding:32px;color:#fff;" +
        "background:linear-gradient(160deg,rgba(var(--bs-primary-rgb),.16),rgba(var(--bs-primary-rgb),.03)),#07101f;" +
        "--al-border-bg:conic-gradient(from var(--al-border-angle),transparent 0deg,transparent 250deg,rgba(var(--bs-primary-rgb),.85) 312deg,#fff 331deg,rgba(var(--bs-primary-rgb),.85) 350deg,transparent 360deg);" +
        "transform:translateY(14px) scale(.97);transition:transform .35s cubic-bezier(.16,1,.3,1);animation:be-bg-spin 3.2s linear infinite}" +
        ".tm-modal.is-open .tm-box{transform:none}" +
        ".tm-fx{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}" +
        ".tm-box > :not(.tm-fx){position:relative;z-index:1}" +
        ".tm-box h2{margin:0 0 8px;font-size:1.25rem;font-weight:700;color:#fff}" +
        ".tm-box p{margin:0 0 32px;font-size:.85rem;line-height:1.55;color:rgba(255,255,255,.75)}" +
        ".tm-ico{width:52px;margin-bottom:24px;color:var(--bs-primary)}" +
        ".tm-box .btn:focus-visible{outline:2px solid #fff;outline-offset:3px}" +
        "@media (prefers-reduced-motion:reduce){.tm-modal,.tm-box{transition:none;animation:none}}";
      document.head.appendChild(css);
      modal = document.createElement("div");
      modal.className = "tm-modal";
      modal.hidden = true;
      // Alfuix shapes: the card is a cut-corner frame with a border that follows the cut (al-clip-border),
      // the icon a hexagon badge, the buttons cut-corner plates
      modal.innerHTML =
        '<div class="text-center tm-box al-corner al-ts-20 al-be-20 al-border al-border-2" role="dialog" aria-modal="true" aria-labelledby="tmTitle" aria-describedby="tmText">' +
        '<canvas class="tm-fx" aria-hidden="true"></canvas>' +
        '<span class="tm-ico d-inline-flex al-flex-center al-hexa al-hexa-inlay al-inlay-5 al-inlay-bg-primary-25 al-hexa-border al-border-2 al-border-primary-50" aria-hidden="true"><i class="bi bi-moon-stars position-relative fs-5"></i></span>' +
        '<h2 id="tmTitle">Best viewed in dark mode</h2>' +
        '<p id="tmText">For a better visual experience, stay on the dark theme. In the light theme some colours, glows and effects look different.</p>' +
        '<div class="d-inline-flex align-items-center gap-3">' +
          '<div class="position-relative d-inline-flex">' +
            '<span class="position-absolute z-1 top-0 start-0 al-size-8 border border-4 border-secondary border-end-0 border-bottom-0 pe-none"></span>' +
            '<span class="position-absolute z-1 top-0 end-0 al-size-8 border border-4 border-secondary border-start-0 border-bottom-0 pe-none"></span>' +
            '<button type="button" data-tm="light" class="btn bg-white bg-opacity-25 w-100 border-0 rounded-0 al-clip al-b-clip-x al-extend-b-35 al-b-6 fw-bold px-4 al-hover-glow">' +
              '<span class="d-inline-flex align-items-center gap-2 pb-2 al-fs-14 text-white fw-medium">Switch to Light</span>' +
            '</button>' +
            '<span class="al-trapezoid-t-4 al-trapezoid-w-64px text-primary position-absolute bottom-0 start-50 translate-middle-x"></span>' +
            '<span class="position-absolute z-1 bottom-0 start-0 al-size-8 border border-4 border-secondary border-end-0 border-top-0 pe-none"></span>' +
            '<span class="position-absolute z-1 bottom-0 end-0 al-size-8 border border-4 border-secondary border-start-0 border-top-0 pe-none"></span>' +
          '</div>' +
          '<div class="position-relative d-inline-flex">' +
            '<span class="position-absolute z-1 top-0 start-0 al-size-8 border border-4 border-secondary border-end-0 border-bottom-0 pe-none"></span>' +
            '<span class="position-absolute z-1 top-0 end-0 al-size-8 border border-4 border-secondary border-start-0 border-bottom-0 pe-none"></span>' +
            '<button type="button" data-tm="dark" class="tm-stay btn bg-primary w-100 border-0 rounded-0 al-clip al-b-clip-x al-extend-b-35 al-b-6 fw-bold px-4 al-hover-glass-shine">' +
              '<span class="d-inline-flex pb-2 al-fs-14 text-dark fw-medium">Stay on dark</span>' +
            '</button>' +
            '<span class="al-trapezoid-t-4 al-trapezoid-w-64px text-white position-absolute bottom-0 start-50 translate-middle-x"></span>' +
            '<span class="position-absolute z-1 bottom-0 start-0 al-size-8 border border-4 border-secondary border-end-0 border-top-0 pe-none"></span>' +
            '<span class="position-absolute z-1 bottom-0 end-0 al-size-8 border border-4 border-secondary border-start-0 border-top-0 pe-none"></span>' +
          '</div>' +
        '</div></div>';
      document.body.appendChild(modal);
      modal.addEventListener("click", function (e) {
        var b = e.target.closest("[data-tm]");
        if (b) close(b.dataset.tm === "light");
        else if (e.target === modal) close(false);
      });
      document.addEventListener("keydown", function (e) {
        if (modal.hidden) return;
        if (e.key === "Escape") close(false);
        if (e.key === "Tab") { // keep focus inside the dialog
          var f = modal.querySelectorAll("[data-tm]"), first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
    }
    modal.opener = opener;
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add("is-open"); });
    modal.querySelector(".tm-stay").focus();
    startFx();
  }
  function close(toLight) {
    modal.classList.remove("is-open");
    stopFx();
    setTimeout(function () { modal.hidden = true; }, 250);
    if (toLight) switchTo("light");
    if (modal.opener) modal.opener.focus();
  }

  // A slow day/night sky inside the modal: a sun with light rays and a moon with moonlight arc across the
  // sky on opposite sides, with twinkling stars at night. The current theme sets which body is up (dark =
  // moon and stars; light = sun). Off (a single still frame) for reduced motion.
  var fxRaf = 0;
  function startFx() {
    var cv = modal.querySelector(".tm-fx");
    if (!cv) return;
    var motionOK = window.matchMedia && matchMedia("(prefers-reduced-motion: no-preference)").matches;
    var ctx = cv.getContext("2d"), box = cv.parentNode, dpr = Math.min(window.devicePixelRatio || 1, 2), w = 0, h = 0;
    var TAU = Math.PI * 2;
    var stars = [];
    function size() {
      var r = box.getBoundingClientRect(); w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      for (var i = 0; i < 46; i++) stars.push({ x: Math.random() * w, y: Math.random() * h * 0.78, s: 0.5 + Math.random() * 1.4, tw: Math.random() * TAU, sp: 1.5 + Math.random() * 2.5 });
    }
    size();

    // one body on an arc across the upper sky
    // keep the sun/moon in the lower half of the modal (never above the vertical mid-point)
    function arc(phase) { return { x: w * 0.5 + Math.cos(phase) * w * 0.44, y: h * 0.74 - Math.max(0, Math.sin(phase)) * h * 0.2, up: Math.max(0, Math.sin(phase)) }; }

    function moon(p, a) {
      if (a <= 0.01) return;
      var r = Math.min(w, h) * 0.085;
      // moonlight halo
      var halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 6);
      halo.addColorStop(0, "rgba(207,226,255," + (0.33 * a).toFixed(3) + ")");
      halo.addColorStop(0.5, "rgba(160,190,240," + (0.1 * a).toFixed(3) + ")");
      halo.addColorStop(1, "rgba(160,190,240,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(p.x, p.y, r * 6, 0, TAU); ctx.fill();
      // disc
      var g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.2, p.x, p.y, r);
      g.addColorStop(0, "rgba(245,248,255," + a.toFixed(3) + ")");
      g.addColorStop(1, "rgba(198,214,245," + a.toFixed(3) + ")");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
      // craters
      ctx.fillStyle = "rgba(150,170,210," + (0.5 * a).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p.x - r * 0.35, p.y - r * 0.1, r * 0.22, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + r * 0.28, p.y + r * 0.25, r * 0.16, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + r * 0.1, p.y - r * 0.35, r * 0.1, 0, TAU); ctx.fill();
    }
    function sun(p, a, t) {
      if (a <= 0.01) return;
      var r = Math.min(w, h) * 0.09;
      // sunlight glow
      var halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 7);
      halo.addColorStop(0, "rgba(255,214,130," + (0.42 * a).toFixed(3) + ")");
      halo.addColorStop(0.5, "rgba(255,180,90," + (0.12 * a).toFixed(3) + ")");
      halo.addColorStop(1, "rgba(255,180,90,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(p.x, p.y, r * 7, 0, TAU); ctx.fill();
      // rays
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 0.25);
      ctx.strokeStyle = "rgba(255,206,120," + (0.5 * a).toFixed(3) + ")"; ctx.lineWidth = 2;
      for (var i = 0; i < 12; i++) {
        var ang = (i / 12) * TAU, len = r * (1.7 + 0.35 * Math.sin(t * 2 + i));
        ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r * 1.3, Math.sin(ang) * r * 1.3); ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len); ctx.stroke();
      }
      ctx.restore();
      // disc
      var g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.2, p.x, p.y, r);
      g.addColorStop(0, "rgba(255,241,200," + a.toFixed(3) + ")");
      g.addColorStop(1, "rgba(255,183,71," + a.toFixed(3) + ")");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
    }

    // theme sets the starting phase: dark -> moon up; light -> sun up
    var dark = getTheme() !== "light";
    var base = dark ? -Math.PI / 2 : Math.PI / 2; // this is the SUN's phase; moon = sun + PI
    var start = performance.now();
    function render(now) {
      var t = (now - start) / 1000;
      var sunPh = base + (motionOK ? t * 0.24 : 0);
      var moonPh = sunPh + Math.PI;
      var sp = arc(sunPh), mp = arc(moonPh);
      ctx.clearRect(0, 0, w, h);
      // stars fade in with the night (the moon's height)
      var night = mp.up;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = 0.5 + 0.5 * Math.sin((motionOK ? t : 1) * s.sp + s.tw);
        ctx.fillStyle = "rgba(220,232,255," + (night * (0.25 + tw * 0.45) * (s.s / 1.9)).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, TAU); ctx.fill();
      }
      // keep the bodies faint so they sit behind the content, not merge with it
      var DIM = 0.4;
      // draw whichever is lower first
      if (sp.y > mp.y) { sun(sp, sp.up * DIM, t); moon(mp, mp.up * DIM); } else { moon(mp, mp.up * DIM); sun(sp, sp.up * DIM, t); }
      if (motionOK) fxRaf = requestAnimationFrame(render);
    }
    if (motionOK) fxRaf = requestAnimationFrame(render); else render(start);
  }
  function stopFx() { if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = 0; } }

  // Inner pages (light-pages.css): the page navs and the theme switch take the height of the header's
  // main button, so the three line up. The button's height differs from page to page, so it is measured
  function matchHeader() {
    var row = document.querySelector("header .row:has(> .col-auto > [data-theme-toggle])");
    if (!row || !document.querySelector('link[href*="light-pages.css"]')) return;
    var cols = row.querySelectorAll(":scope > .col-auto");
    var cta = cols[cols.length - 1];
    var el = cta && (cta.querySelector("a, button") || cta);
    var h = el ? Math.round(el.getBoundingClientRect().height) : 0;
    if (h > 20) row.closest("header").style.setProperty("--lp-hh", h + "px");
  }
  document.addEventListener("DOMContentLoaded", matchHeader);
  window.addEventListener("load", matchHeader);
  window.addEventListener("resize", matchHeader);

  // Inner pages, light theme: find the panels the page still paints dark (demo screens, consoles, floating
  // labels, map nodes...). Solid ones become "dark islands" (.lp-dark: light text inside); half-see-through
  // ones, which turn grey on a light page, become light glass (.lp-wash). Re-checked as demos change
  var islandsTimer = 0;
  var pending = [];
  function islands(roots) {
    if (!document.querySelector('link[href*="light-pages.css"]')) return;
    var light = getTheme() === "light";
    if (!roots) document.querySelectorAll(".lp-dark, .lp-wash").forEach(function (el) {
      if (!light) { el.classList.remove("lp-dark", "lp-wash", "lp-solid"); el.style.removeProperty("--lp-solid"); }
    });
    if (!light) return;
    var all = [];
    (roots || [document.body]).forEach(function (r) {
      if (!r.isConnected) return;
      all.push(r);
      Array.prototype.push.apply(all, r.querySelectorAll("*"));
    });
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.classList.contains("lp-dark") || el.classList.contains("lp-wash")) continue;
      if (el.closest(".lp-dark") || el.closest("#fui-global-loader")) continue;
      var tag = el.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "svg" || tag === "path" || tag === "CANVAS" || tag === "IMG") continue;
      var bg = getComputedStyle(el).backgroundColor;
      var m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/);
      if (!m) continue;
      var a = m[4] === undefined ? 1 : +m[4];
      if (a < 0.15) continue;
      var lum = (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255;
      if (lum > 0.3) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 14 || r.height < 14) continue;
      // white fills (bg-white utilities) only look dark because "white" is ink in the light theme
      var whiteFill = /\bbg-white\b/.test(el.className) || el.classList.contains("btn-light");
      if (a >= 0.45 && !whiteFill) {
        el.classList.add("lp-dark");
        if (a < 0.92) {
          // see-through dark glass turns grey over a light page: give it the solid colour it had over the dark page
          var mix = function (c) { return Math.round(c * a + 11 * (1 - a)); };
          el.style.setProperty("--lp-solid", "rgb(" + mix(+m[1]) + "," + mix(+m[2]) + "," + mix(+m[3]) + ")");
          el.classList.add("lp-solid");
        }
      } else {
        el.classList.add("lp-wash");
      }
    }
  }
  // Last check, light theme: any text that still has too little contrast with what is behind it (ink on ink,
  // white on white, a pale accent on a pale panel) is given ink or white, whichever reads better.
  // Marked [data-lp-c] and undone when the page goes back to dark
  function rgbaOf(s) {
    var m = s && s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
    return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;
  }
  function relLum(c) {
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }
  function ratio(a, b) { var x = relLum(a), y = relLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  var INK = [15, 27, 45], PAPER = [255, 255, 255];
  function fixText(roots) {
    if (getTheme() !== "light") {
      document.querySelectorAll("[data-lp-c]").forEach(function (el) { el.style.removeProperty("color"); el.removeAttribute("data-lp-c"); });
      return;
    }
    var page = rgbaOf(getComputedStyle(document.body).backgroundColor) || [238, 241, 246, 1];
    var all = [];
    (roots || [document.body]).forEach(function (r) { if (r.isConnected) { all.push(r); Array.prototype.push.apply(all, r.querySelectorAll("*")); } });
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.hasAttribute("data-lp-c") || el.closest("svg, canvas, #fui-global-loader")) continue;
      var own = false;
      for (var n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3 && n.textContent.trim().length > 1) { own = true; break; } }
      if (!own) continue;
      var cs = getComputedStyle(el);
      if (cs.backgroundClip === "text" || cs.webkitBackgroundClip === "text") continue;
      var c = rgbaOf(cs.color);
      if (!c) continue;
      var chain = [], x = el, img = false;
      while (x && x !== document.body && x !== document.documentElement) { // the body is the page colour (its wash is faint)
        var xs = getComputedStyle(x), bg = rgbaOf(xs.backgroundColor);
        if (bg && bg[3] > 0) chain.push(bg);
        if (xs.backgroundImage !== "none" && (!bg || bg[3] < 0.98)) {
          if (/url\(/.test(xs.backgroundImage)) { img = true; break; }
          // a colour gradient: use the average of its stops as the background
          var stops = xs.backgroundImage.match(/rgba?\([^)]*\)/g) || [];
          if (stops.length) {
            var sum = [0, 0, 0, 0];
            stops.forEach(function (t) { var v = rgbaOf(t); sum[0] += v[0]; sum[1] += v[1]; sum[2] += v[2]; sum[3] += v[3]; });
            chain.push([sum[0] / stops.length, sum[1] / stops.length, sum[2] / stops.length, sum[3] / stops.length]);
          }
        }
        if (bg && bg[3] >= 0.98) break;
        x = x.parentElement;
      }
      if (img) continue; // text on a picture or gradient: left as designed
      var base = page.slice();
      for (var k = chain.length - 1; k >= 0; k--) {
        var q = chain[k];
        base = [q[0] * q[3] + base[0] * (1 - q[3]), q[1] * q[3] + base[1] * (1 - q[3]), q[2] * q[3] + base[2] * (1 - q[3]), 1];
      }
      var fc = [c[0] * c[3] + base[0] * (1 - c[3]), c[1] * c[3] + base[1] * (1 - c[3]), c[2] * c[3] + base[2] * (1 - c[3])];
      if (ratio(fc, base) >= 3) continue;
      var useInk = ratio(INK, base) >= ratio(PAPER, base);
      el.style.setProperty("color", useInk ? "rgb(15, 27, 45)" : "#fff", "important");
      el.setAttribute("data-lp-c", "");
    }
  }
  function islandsSoon() { clearTimeout(islandsTimer); islandsTimer = setTimeout(function () { islands(); fixText(); }, 120); }
  var addedTimer = 0;
  function islandsAdded() {
    if (addedTimer) return; // at most one pass every 400ms while a demo keeps adding nodes
    addedTimer = setTimeout(function () { addedTimer = 0; var r = pending; pending = []; islands(r); fixText(r); }, 400);
  }
  document.addEventListener("DOMContentLoaded", function () {
    if (!document.querySelector('link[href*="light-pages.css"]')) return;
    islandsSoon();
    window.addEventListener("load", islandsSoon);
    // demos also restyle existing nodes (states, tabs): a light full pass every few seconds catches those
    setInterval(function () { if (!document.hidden && getTheme() === "light") { islands(); fixText(); } }, 3000);
    window.addEventListener("themechange", function () { requestAnimationFrame(function () { islands(); fixText(); }); });
    if ("MutationObserver" in window) {
      new MutationObserver(function (list) {
        if (getTheme() !== "light") return;
        for (var k = 0; k < list.length; k++) {
          list[k].addedNodes.forEach(function (n) { if (n.nodeType === 1) pending.push(n); });
        }
        if (pending.length) islandsAdded();
      }).observe(document.body, { childList: true, subtree: true });
    }
  });


})();
