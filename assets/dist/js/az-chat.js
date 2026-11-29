/*!
 * Azad AI: Mohammad Azad's scripted digital twin. A full-screen chat that answers questions about the portfolio.
 * Ported from the KogBee AI chat (kbchat.js): same matching engine and conversation feel, but full screen only,
 * opened from the header button ([data-azc-open]), the side nav, the right-click Quick actions card or a #ask-azad link.
 * Pre-written answers only (az-chat-data.js). No AI model, no server, nothing stored except two localStorage flags.
 *
 * Add to a page: <link rel="stylesheet" href="…/assets/dist/css/az-chat.css"> in the head, then before </body>:
 * <script src="…/assets/dist/js/az-chat-data.js" defer></script>
 * <script src="…/assets/dist/js/az-chat.js" defer></script>
 *
 * © 2026 Mohammad Azad
 */
(function () {
  "use strict";
  if (window.AZChat || !window.AZC_DATA) return;
  var D = window.AZC_DATA;
  var HOME = D.HOME, TOPICS = D.TOPICS, INTENTS = D.INTENTS, PROJECTS = D.PROJECTS, BLOCKS = D.BLOCKS, NOTES = D.NOTES;

  // links in the data are relative to the site root; work out the root from this script's own path
  var me = document.currentScript || document.querySelector('script[src*="az-chat.js"]');
  var ROOT = me ? me.getAttribute("src").replace(/assets\/dist\/js\/az-chat\.js.*$/, "") : "";
  var ON_ABOUT = /about\.html$/i.test(location.pathname);

  var SEEN_KEY = "az-chat-seen", TOPIC_KEY = "az-chat-topic";
  var WEAK = new Set("mohammad azad yourself you work design designer designs ui ux project projects experience page site app apps product products more about thing things good best".split(" "));
  var STOP = new Set(D.STOP);
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isPhone = function () { return window.matchMedia("(max-width: 767.98px)").matches; };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  var track = function (name, params) { try { if (window.azTrack) window.azTrack(name, params); else if (window.gtag) window.gtag("event", name, params); } catch (e) { /* ignore */ } };
  var pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };

  // ------------------------------------------------------------------ text helpers (same engine as KogBee)
  var norm = function (s) { return " " + String(s).toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9.+\s-]/g, " ").replace(/\.(\s|$)/g, " ").replace(/\s+/g, " ").trim() + " "; };
  var stem = function (w) { return w.length > 4 && /es$/.test(w) && !/ses$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; };
  var tokensOf = function (s) { return norm(s).trim().split(" ").filter(Boolean); };
  function lev1(a, b) { // true when a and b are at most one edit apart
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  function scoreKeys(keys, text, toks) {
    var score = 0, strong = false;
    var tset = new Set(toks.map(stem));
    keys.forEach(function (key) {
      key = key.toLowerCase();
      if (key.indexOf(" ") > -1) {
        if (text.indexOf(" " + key + " ") > -1) { score += 2 + key.split(" ").length * 1.5; strong = true; }
        return;
      }
      var k = stem(key), w = WEAK.has(key) ? 0.7 : 2;
      if (tset.has(k)) { score += w; if (w > 1) strong = true; }
      else if (k.length >= 5 && toks.some(function (x) { return x.length >= 4 && lev1(stem(x), k); })) score += w * 0.6;
    });
    return { score: score, strong: strong };
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function md(s) {
    var out = [], list = false;
    String(s).split("\n").forEach(function (line) {
      var h = esc(line).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      if (line.indexOf("• ") === 0) { if (!list) { out.push("<ul>"); list = true; } out.push("<li>" + h.slice(2) + "</li>"); return; }
      if (list) { out.push("</ul>"); list = false; }
      out.push(h + "<br>");
    });
    if (list) out.push("</ul>");
    return out.join("").replace(/<br>$/, "");
  }
  var timeNow = function () { return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };
  // "__career" style references expand to their shared answer
  var expand = function (parts) { return [].concat.apply([], parts.map(function (p) { return p.indexOf("__") === 0 && BLOCKS[p.slice(2)] ? BLOCKS[p.slice(2)] : [p]; })); };

  // ------------------------------------------------------------------ icons
  var LOGO = '<svg viewBox="0 0 150 150" aria-hidden="true"><path d="M108.977 32.8876C110.622 32.6554 112.565 33.4606 113.678 34.6777C113.961 34.9877 114.644 35.879 114.688 36.2862C115.055 39.7157 114.98 43.2141 114.982 46.6632L114.982 65.089L114.985 95.6876C114.987 101.181 115.05 106.689 114.902 112.179C114.832 114.799 112.582 116.633 110.173 117.173C107.608 117.253 105.591 116.195 104.329 113.893L104.265 113.775C103.5 112.38 103.744 103.7 103.743 101.59L103.741 80.412L103.738 52.7612C103.738 47.8483 103.649 42.8832 103.866 37.9788C103.992 35.1301 106.261 33.2173 108.977 32.8876Z" fill="currentColor"/><path d="M39.6544 32.8337C41.0415 32.7956 42.0067 32.8282 43.3119 33.4666C44.5334 34.0668 45.4652 35.1291 45.9009 36.4181C46.3606 37.8206 46.2501 48.6637 46.2527 50.7099L46.2429 82.1088L46.252 101.153C46.2525 104.677 46.3088 108.236 46.1804 111.756C46.0779 114.563 44.6077 116.233 41.9652 117.036C38.0235 117.616 35.3473 115.448 35.1556 111.473C34.9257 106.705 35.0189 101.911 35.0176 97.1337L35.0163 73.4767L35.02 51.7327C35.0195 47.7057 34.991 43.6732 35.0585 39.6501C35.0876 37.9038 35.1829 36.3743 36.3767 34.9973C37.3961 33.8214 38.236 33.3487 39.6544 32.8337Z" fill="currentColor"/><path d="M53.908 53.1914C56.1947 52.9411 57.7199 52.9893 59.3355 54.881C61.6469 57.5877 63.4503 60.7671 65.3689 63.7706L74.7116 78.3078C79.3265 73.8542 88.7255 54.9866 92.2672 53.4445C93.5736 52.8757 95.9568 53.0381 97.2547 53.5787C99.0957 54.3458 99.749 56.3804 100.457 58.0719C99.6333 60.0521 94.6252 67.7496 93.225 70.037C92.0068 71.7473 90.2927 74.6998 89.1204 76.5644L80.8099 89.7901C79.3497 92.1185 76.7562 96.4914 74.9086 98.3586C72.6824 95.4706 70.2787 91.4827 68.3104 88.3722C64.9581 83.1136 61.6458 77.8295 58.3734 72.5207C55.6439 68.1312 52.5669 63.6695 50.1416 59.1097C48.7635 56.5188 51.6975 54.1706 53.908 53.1914Z" fill="currentColor"/></svg>';
  var ICON = {
    close: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.9"/></svg>',
    send: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10l14-6-5 14-2.4-5.6z" fill="currentColor"/></svg>',
    reset: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 1 0 2-4.5M4 3.5V7h3.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    menu: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h9" stroke="currentColor" stroke-width="1.8"/></svg>'
  };
  var ALL = [HOME].concat(TOPICS);
  var topicById = function (id) { return ALL.filter(function (t) { return t.id === id; })[0]; };

  // ------------------------------------------------------------------ DOM
  function build() {
    var root = document.createElement("div");
    root.className = "azc";
    root.innerHTML =
      '<div class="azc-backdrop" aria-hidden="true"></div>' +
      '<section id="azc-panel" class="azc-panel al-clip al-corner-all-16 al-border al-border-2" role="dialog" aria-modal="true" aria-label="Azad AI chat" hidden>' +
        '<canvas class="azc-fx" aria-hidden="true"></canvas>' +
        '<aside class="azc-side" aria-label="Azad AI menu">' +
          '<div class="azc-side__brand"><span class="azc-side__logo al-hexa al-hexa-border">' + LOGO + '</span><div><b>Azad AI</b><small>Mohammad\'s digital twin</small></div></div>' +
          '<button type="button" class="azc-side__new al-clip al-corner-all-6" data-azc="reset">' + ICON.reset + '<span>New conversation</span></button>' +
          '<p class="azc-side__label">Talk about</p>' +
          '<div class="azc-side__list">' + ALL.map(function (t) {
            return '<button type="button" class="azc-sidetopic al-clip al-corner-all-6" data-topic="' + t.id + '" style="--mc:' + t.c + ';--mcl:' + t.cl + '"><i class="bi ' + t.icon + '" aria-hidden="true"></i><span><b>' + esc(t === HOME ? "Everything" : t.name) + '</b><small>' + esc(t === HOME ? "Ask me anything" : t.sub) + '</small></span></button>';
          }).join("") + '</div>' +
          '<p class="azc-side__label azc-side__label--explore">Explore</p>' +
          '<div class="azc-side__links">' +
            '<button type="button" data-azc-go="tab:my-work"><i class="bi bi-columns-gap"></i> My work</button>' +
            '<button type="button" data-azc-go="about.html"><i class="bi bi-person"></i> About me</button>' +
            '<button type="button" data-azc-act="resume"><i class="bi bi-file-earmark-arrow-down"></i> Résumé (PDF)</button>' +
            '<button type="button" data-azc-act="email"><i class="bi bi-envelope"></i> ' + esc(D.EMAIL) + '</button>' +
          '</div>' +
        '</aside>' +
        '<header class="azc-head">' +
          '<span class="azc-head__ava al-hexa al-hexa-border">' + LOGO + '</span>' +
          '<div class="azc-head__txt"><strong class="azc-head__name">Azad AI</strong>' +
          '<span class="azc-head__sub"><i class="azc-dot"></i><span data-azc-status>Online · pre-written answers</span></span></div>' +
          '<div class="azc-head__btns">' +
            '<button type="button" class="azc-ibtn" data-azc="reset" aria-label="Start over" title="Start over">' + ICON.reset + '</button>' +
            '<button type="button" class="azc-ibtn" data-azc="close" aria-label="Close chat" title="Close (Esc)">' + ICON.close + '</button>' +
          '</div>' +
        '</header>' +
        '<nav class="azc-topics" aria-label="Choose a topic">' + ALL.map(function (t) {
          return '<button type="button" class="azc-topic al-clip al-corner-all-5" data-topic="' + t.id + '" style="--mc:' + t.c + ';--mcl:' + t.cl + '" aria-pressed="false"><i class="bi ' + t.icon + '" aria-hidden="true"></i>' + esc(t.short) + '</button>';
        }).join("") + '</nav>' +
        '<div class="azc-log" role="log" aria-live="polite"></div>' +
        '<div class="azc-chipbar">' +
          '<button type="button" class="azc-chipnav azc-chipnav--prev" data-chipnav="-1" aria-label="Previous suggestions" tabindex="-1"><i class="bi bi-chevron-left"></i></button>' +
          '<div class="azc-chips" role="group" aria-label="Suggestions"></div>' +
          '<button type="button" class="azc-chipnav azc-chipnav--next" data-chipnav="1" aria-label="More suggestions" tabindex="-1"><i class="bi bi-chevron-right"></i></button>' +
        '</div>' +
        '<form class="azc-form al-clip al-corner-all-8 al-border al-border-1" autocomplete="off">' +
          '<span class="azc-form__prompt" aria-hidden="true">›</span>' +
          '<input class="azc-input" id="azc-input" name="azc-message" type="text" maxlength="300" placeholder="Ask about my work, career, products…" aria-label="Message Azad AI" enterkeyhint="send">' +
          '<button type="submit" class="azc-send al-hexa" aria-label="Send">' + ICON.send + '</button>' +
        '</form>' +
        '<div class="azc-foot"><span data-azc-term>azad@portfolio:~$ ready</span><span>Pre-written answers · no data stored</span></div>' +
      '</section>';
    document.body.appendChild(root);
    return root;
  }

  // ------------------------------------------------------------------ tiny particle burst (hexagon sparks in the theme colour)
  function createFx(canvas) {
    var ctx = canvas.getContext("2d"), parts = [], raf = 0, dpr = 1, color = "#59ffc0";
    function resize() {
      var r = canvas.parentElement.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    }
    function hex(x, y, s) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i; ctx[i ? "lineTo" : "moveTo"](x + s * Math.cos(a), y + s * Math.sin(a)); }
      ctx.closePath();
    }
    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts = parts.filter(function (p) { return p.life > 0; });
      parts.forEach(function (p) {
        p.vy += 0.06; p.x += p.vx; p.y += p.vy; p.life -= 1; p.r += 0.02;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
        ctx.fillStyle = p.c; hex(p.x * dpr, p.y * dpr, p.s * dpr); ctx.fill();
      });
      ctx.globalAlpha = 1;
      raf = parts.length ? requestAnimationFrame(frame) : 0;
    }
    return {
      setTheme: function (c) { color = c; },
      burst: function (at, n, big) {
        if (reducedMotion) return;
        resize();
        for (var i = 0; i < (n || 36); i++) {
          var a = Math.random() * Math.PI * 2, sp = (big ? 2.4 : 1.6) + Math.random() * (big ? 4 : 2.6);
          parts.push({ x: at.x, y: at.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, s: 2 + Math.random() * 3.5, life: 50 + Math.random() * 40, r: 0, c: Math.random() < 0.7 ? color : "#ffffff" });
        }
        if (!raf) raf = requestAnimationFrame(frame);
      }
    };
  }

  function init() {
    if (document.querySelector(".azc")) return;
    var root = build();
    var $ = function (s) { return root.querySelector(s); };
    var panel = $(".azc-panel"), log = $(".azc-log"), chipsEl = $(".azc-chips"), chipbar = $(".azc-chipbar");
    var form = $(".azc-form"), input = $(".azc-input"), statusEl = $("[data-azc-status]"), termEl = $("[data-azc-term]");
    var fx = createFx($(".azc-fx"));

    var open = false, started = false, busy = false, topic = HOME, opener = null;
    var noteIdx = Math.floor(Math.random() * NOTES.length);
    var queue = [];

    // keep the page's own wheel / touch handlers out of the chat. Right-click is left alone, so the site's
    // Quick actions card (context-nav.js) works inside the chat too; it already skips the input field.
    ["wheel", "touchstart", "touchmove", "touchend"].forEach(function (ev) {
      panel.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });

    // ---------------------------------------------------------------- theme / topic
    var isLight = function () { return document.documentElement.getAttribute("data-theme") === "light"; };
    function applyTheme(t) {
      var c = isLight() ? t.cl : t.c, c2 = isLight() ? t.cl2 : t.c2;
      root.style.setProperty("--c", c); root.style.setProperty("--c2", c2);
      fx.setTheme(c);
      root.querySelectorAll(".azc-topic").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.topic === t.id)); });
      root.querySelectorAll(".azc-sidetopic").forEach(function (b) { if (b.dataset.topic === t.id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      var cur = root.querySelector('.azc-topic[data-topic="' + t.id + '"]'), nav = cur && cur.parentElement;
      if (nav && nav.clientWidth) nav.scrollTo({ left: cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2, behavior: reducedMotion ? "auto" : "smooth" });
      statusEl.textContent = t === HOME ? "Online · pre-written answers" : "Topic: " + t.name;
      termEl.textContent = "azad@portfolio:~/" + (t === HOME ? "" : t.id) + "$ ready";
    }
    new MutationObserver(function () { applyTheme(topic); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    function setTopic(id, opts) {
      opts = opts || {};
      var t = topicById(id);
      if (!t || t === topic) return;
      topic = t; store.set(TOPIC_KEY, t.id); applyTheme(t);
      track("chat_topic", { topic: t.id });
      if (opts.silent) return;
      if (t === HOME) {
        sys("Back to everything");
        say({ text: ["Back to the big picture. Ask me anything about my work, products or career. 🙂"], chips: D.NAV_CHIPS });
      } else {
        sys("Topic · " + t.name);
        say({ text: [t.intro], card: t, chips: topicChips(t), fx: "suggest" });
      }
    }
    function topicChips(t) {
      var asks = {
        career: ["Where do you work now?", "What did you do at Skymet?", "Have you mentored designers?"],
        work: ["Which project should I start with?", "Show me your dashboards", "Security and government work"],
        products: ["Tell me about Vault Zero", "What is Mizan?", "What is Alfuix?"],
        labs: ["Tell me about the Burj Al Arab story", "What is Ocean Run?", "What awards have you won?"],
        skills: ["Do you code?", "How do you use AI?", "Which design tools do you use?"],
        hire: ["What roles are you open to?", "Can we work on a project together?", "What are your rates?"]
      }[t.id] || [];
      return asks.map(function (q) { return { label: q, ask: q }; }).concat([{ label: t.link.label, go: t.link.go }, { label: "🧭 Back to everything", topic: "home" }]);
    }

    // ---------------------------------------------------------------- rendering
    var scroll = function () { log.scrollTo({ top: log.scrollHeight, behavior: reducedMotion ? "auto" : "smooth" }); };
    function sys(text) {
      var el = document.createElement("div"); el.className = "azc-sys"; el.textContent = "› " + text;
      log.appendChild(el); scroll();
    }
    function bubble(html, opts) {
      opts = opts || {};
      var row = document.createElement("div");
      row.className = "azc-row azc-row--bot";
      row.innerHTML = '<span class="azc-ava al-hexa al-hexa-border">' + LOGO + '</span>' +
        '<div class="azc-stack"><div class="azc-bubble al-clip al-corner-all-8 al-border al-border-1 ' + (opts.extra || "") + '">' + html + '</div>' +
        (opts.meta !== false ? '<span class="azc-meta">Azad AI · ' + timeNow() + '</span>' : "") + '</div>';
      log.appendChild(row);
      return row;
    }
    function userBubble(text) {
      var row = document.createElement("div");
      row.className = "azc-row azc-row--me";
      row.innerHTML = '<div class="azc-stack"><div class="azc-bubble al-clip al-corner-all-8">' + esc(text) + '</div><span class="azc-meta">You · ' + timeNow() + ' <b class="azc-tick">✓</b></span></div>';
      log.appendChild(row); scroll();
    }
    function typingRow() {
      var row = document.createElement("div");
      row.className = "azc-row azc-row--bot azc-typing";
      row.innerHTML = '<span class="azc-ava al-hexa al-hexa-border">' + LOGO + '</span><div class="azc-stack"><div class="azc-bubble al-clip al-corner-all-8 al-border al-border-1"><i></i><i></i><i></i></div><span class="azc-meta">Azad AI is typing…</span></div>';
      log.appendChild(row); scroll();
      return row;
    }
    function topicCards(ids) {
      var list = ids ? TOPICS.filter(function (t) { return ids.indexOf(t.id) > -1; }) : TOPICS;
      return '<div class="azc-cards">' + list.map(function (t) {
        return '<button type="button" class="azc-tcard al-clip al-corner-all-6 al-border al-border-1" data-topic="' + t.id + '" style="--mc:' + t.c + ';--mcl:' + t.cl + '"><i class="bi ' + t.icon + '" aria-hidden="true"></i><b>' + esc(t.name) + '</b><small>' + esc(t.sub) + '</small></button>';
      }).join("") + '</div>';
    }
    function topicCard(t) {
      return '<div class="azc-card al-clip al-corner-all-6 al-border al-border-1" style="--mc:' + t.c + ';--mcl:' + t.cl + '">' +
        '<div class="azc-card__top"><i class="bi ' + t.icon + '" aria-hidden="true"></i><div><b>' + esc(t.name) + '</b><small>' + esc(t.sub) + '</small></div></div>' +
        '<p>' + esc(t.desc) + '</p><ul>' + t.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + '</ul></div>';
    }
    function projectCard(p) {
      var t = topicById(p.t) || HOME;
      return '<div class="azc-card al-clip al-corner-all-6 al-border al-border-1" style="--mc:' + t.c + ';--mcl:' + t.cl + '">' +
        '<div class="azc-card__top"><i class="bi ' + (p.t === "products" ? "bi-layout-text-window" : "bi-columns-gap") + '" aria-hidden="true"></i><div><b>' + esc(p.n) + '</b><small>' + (p.t === "products" ? "Template" : "Case study") + '</small></div></div>' +
        '<p>' + esc(p.d) + '</p></div>';
    }
    function noteCard(text) {
      noteIdx = (noteIdx + 1) % NOTES.length;
      return '<div class="azc-note"><span class="azc-note__hex al-hexa"><i class="bi bi-lightbulb"></i></span><div><small>Did you know? #' + (noteIdx + 1) + '</small><p>' + md(text) + '</p></div></div>';
    }
    function setChips(list) {
      list = list || [];
      chipsEl.innerHTML = "";
      list.forEach(function (c, i) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "azc-chip al-clip al-corner-all-5 al-border al-border-1";
        b.textContent = c.label; b.style.animationDelay = i * 60 + "ms";
        b._chip = c;
        chipsEl.appendChild(b);
      });
      chipbar.classList.toggle("has-chips", list.length > 0);
      chipsEl.scrollLeft = 0;
      requestAnimationFrame(function () { chipEdges(); scroll(); });
      setTimeout(function () { chipEdges(); scroll(); }, 340);
    }
    var point = function (el, fx2, fy) {
      var r = el.getBoundingClientRect(), p = panel.getBoundingClientRect();
      return { x: r.left - p.left + r.width * (fx2 == null ? 0.5 : fx2), y: r.top - p.top + r.height * (fy == null ? 0.5 : fy) };
    };

    // ---------------------------------------------------------------- conversation flow
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, reducedMotion ? Math.min(ms, 120) : ms); }); };
    function say(reply) {
      queue.push(reply);
      if (busy) return;
      busy = true;
      (function next() {
        if (!queue.length) { busy = false; return; }
        play(queue.shift()).then(next);
      })();
    }
    function play(reply) {
      var parts = expand(Array.isArray(reply.text) ? reply.text : [reply.text]);
      setChips([]);
      log.querySelectorAll(".azc-row--me .azc-tick").forEach(function (t) { t.textContent = "✓✓"; t.classList.add("is-seen"); });
      var i = 0;
      function step() {
        if (i >= parts.length) {
          if (reply.chips && reply.chips.length) setChips(reply.chips);
          return Promise.resolve();
        }
        var raw = parts[i], last = i === parts.length - 1, first = i === 0;
        var typing = typingRow();
        termEl.textContent = "azad@portfolio:~$ twin --thinking";
        var len = raw.indexOf("__") === 0 ? 60 : raw.length;
        return wait(Math.min(1700, 450 + len * 11) + (first ? 250 : 0)).then(function () {
          typing.remove();
          var html, extra = "";
          if (raw.indexOf("__topiccards") === 0) { html = topicCards(raw.split(":")[1] ? raw.split(":")[1].split(",") : null); extra = "azc-bubble--wide"; }
          else if (raw.indexOf("__note:") === 0) { html = noteCard(raw.slice(7)); extra = "azc-bubble--note"; }
          else html = md(raw);
          var row = bubble(html, { extra: extra, meta: last });
          if (last && reply.card) row.querySelector(".azc-stack").insertAdjacentHTML("beforeend", topicCard(reply.card));
          if (last && reply.project) row.querySelector(".azc-stack").insertAdjacentHTML("beforeend", projectCard(reply.project));
          scroll();
          if (reply.fx === "spark" && last) fx.burst(point(row.querySelector(".azc-bubble"), 0.2, 0.5), reply.positive ? 60 : 34, reply.positive);
          termEl.textContent = "azad@portfolio:~/" + (topic === HOME ? "" : topic.id) + "$ ready";
          i++;
          return (last ? Promise.resolve() : wait(260)).then(step);
        });
      }
      return step();
    }

    // ---------------------------------------------------------------- understanding
    function answer(q) {
      var text = norm(q), toks = tokensOf(q);
      var emoji = /[\u{1F600}-\u{1F64F}\u{2764}\u{1F44D}\u{1F525}\u{1F60D}\u{1F389}\u{1F49A}\u{2728}\u{1F44F}\u{1F64C}]/u.test(q);

      // 1. the current topic answers first
      if (topic !== HOME) {
        var tb = null;
        topic.qa.forEach(function (qa) { var s = scoreKeys(qa.k, text, toks); if (s.score >= 2 && (!tb || s.score > tb.s)) tb = { s: s.score, qa: qa }; });
        if (tb) return { text: [tb.qa.a], chips: tb.qa.chips ? tb.qa.chips.concat(topicChips(topic).slice(0, 2)) : topicChips(topic), id: topic.id + ":qa" };
        var ov = scoreKeys(["overview", "tell me more", "summary", "summarise", "summarize", "in short", "explain", "details"], text, toks);
        if (ov.score >= 2) return { text: ["Here's the short version: " + topic.desc], card: topic, chips: topicChips(topic), id: topic.id + ":overview" };
      }
      // 2. general intents vs topic answers vs project pages
      var best = null;
      INTENTS.forEach(function (it) {
        var s = scoreKeys(it.k, text, toks);
        if (s.score > 0 && (!best || s.score > best.s || (s.score === best.s && s.strong && !best.strong))) best = { s: s.score, strong: s.strong, it: it };
      });
      // a topic question asked from "Everything" (e.g. "tell me about Vault Zero")
      var tq = null;
      TOPICS.forEach(function (t) { t.qa.forEach(function (qa) { var s = scoreKeys(qa.k, text, toks); if (s.score >= (s.strong ? 2 : 1.2) && (!tq || s.score > tq.s)) tq = { s: s.score, qa: qa, t: t }; }); });
      // a project page by name
      var pr = null;
      PROJECTS.forEach(function (p) { var s = scoreKeys(p.k.concat([p.n.toLowerCase()]), text, toks); if (s.score >= (s.strong ? 2 : 1.2) && (!pr || s.score > pr.s)) pr = { s: s.score, p: p }; });

      if (emoji && (!best || best.s < 2) && !pr && !tq) best = { s: 2, strong: true, it: INTENTS.filter(function (i) { return i.id === "positive"; })[0] };
      // a short positive message ("love it!") stays positive even if it mentions something else
      if (best && toks.length <= 4) {
        var pos = INTENTS.filter(function (i) { return i.id === "positive"; })[0], ps = scoreKeys(pos.k, text, toks).score;
        if (ps >= 2 && ps >= best.s - 0.7) best = { s: ps, strong: true, it: pos };
      }
      var bs = best ? best.s : 0;
      if (pr && pr.s >= bs && (!tq || pr.s >= tq.s)) {
        var pt = topicById(pr.p.t);
        return { text: [pick(["Here's that one:", "Good pick 👇", "Sure, here it is:"])], project: pr.p, chips: [{ label: "Open the case study", go: pr.p.href }, { label: "More " + (pt ? pt.short.toLowerCase() : "work"), topic: pr.p.t }, { label: "🗂️ All work", go: "tab:my-work" }], id: "project:" + pr.p.n };
      }
      if (tq && (tq.s > bs + 0.5 || (bs < 1.4 && tq.s >= 1.2))) {
        return { text: [tq.qa.a], chips: (tq.qa.chips || []).concat([{ label: "More on " + tq.t.short.toLowerCase(), topic: tq.t.id }]), id: tq.t.id + ":qa" };
      }
      if (best && topic !== HOME && !best.strong && !best.it.small) best = null;
      if (best && !best.strong && best.s < 1.4 && toks.length > 2) best = null; // one weak word in a long question isn't enough
      if (best && best.s >= 0.7) {
        var it = best.it;
        var out = it.fact
          ? [pick(["Ooh, I like this one 💡", "Here's a fun one:", "Did you know…"]), "__note:" + NOTES[(noteIdx + 1) % NOTES.length]]
          : it.r();
        return { text: out, chips: it.fact ? [{ label: "Another one 💡", ask: "Another fun fact" }].concat(D.NAV_CHIPS.slice(0, 3)) : (it.chips || []), fx: it.fx, positive: it.positive, id: it.id };
      }
      // 3. nobody knows: a friendly fallback with ways forward
      if (topic !== HOME) return { text: [pick(topic.fallback), "Ask me about one of these, or go back to everything:"], chips: topicChips(topic), fx: "nodata", id: topic.id + ":fallback" };
      return { text: pick(D.FALLBACKS), chips: D.NAV_CHIPS, fx: "nodata", id: "fallback" };
    }

    function send(text) {
      text = String(text || "").trim();
      if (!text) return;
      userBubble(text);
      var r = answer(text);
      track("chat_message", { intent: r.id || "unknown", topic: topic.id });
      say(r);
    }

    // ---------------------------------------------------------------- actions (chips, cards, sidebar)
    function activateTab(name) {
      var pane = document.getElementById("pills-" + name);
      if (!pane) return false;
      if (window.innerWidth < 992) { pane.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" }); return true; }
      var btn = document.querySelector('[data-bs-target="#pills-' + name + '"]');
      if (btn && window.bootstrap && bootstrap.Tab) bootstrap.Tab.getOrCreateInstance(btn).show();
      (btn || pane).scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
      return true;
    }
    function navigate(go) {
      track("chat_action", { action: "go", to: go });
      if (/^https?:/i.test(go)) { window.open(go, "_blank", "noopener"); return; }
      if (go.indexOf("tab:") === 0) {
        var name = go.slice(4);
        if (document.getElementById("pills-" + name)) { close(); setTimeout(function () { activateTab(name); }, 280); }
        else location.href = ROOT + "#pills-" + name;
        return;
      }
      if (go.indexOf("about:") === 0) {
        var hash = go.slice(6);
        if (ON_ABOUT && document.querySelector(hash)) {
          close();
          setTimeout(function () { var a = document.createElement("a"); a.href = hash; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove(); }, 280);
        } else location.href = ROOT + "about.html" + hash;
        return;
      }
      location.href = ROOT + go;
    }
    function act(name) {
      track("chat_action", { action: name });
      if (name === "email") {
        // a real mailto link click: theme.js also copies the address and shows a notice
        var a = document.createElement("a"); a.href = "mailto:" + D.EMAIL; a.style.display = "none";
        document.body.appendChild(a); a.click(); a.remove();
      } else if (name === "resume") window.open(ROOT + D.RESUME, "_blank", "noopener");
      else if (name === "topics") say({ text: ["Pick a topic and I'll answer from that angle first:", "__topiccards"], chips: [{ label: "🧭 Stay with everything", ask: "help" }] });
    }
    function runChip(c) {
      if (c.topic) { setTopic(c.topic); return; }
      if (c.act === "topics") { userBubble(c.label.replace(/^\S+\s/, "")); act("topics"); return; }
      if (c.ask) { send(c.ask); return; }
      if (c.go) { navigate(c.go); return; }
      if (c.act) act(c.act);
    }
    // suggestions: one row that slides sideways (arrows, mouse wheel, drag, touch)
    function chipEdges() {
      var max = chipsEl.scrollWidth - chipsEl.clientWidth;
      chipbar.classList.toggle("can-prev", chipsEl.scrollLeft > 2);
      chipbar.classList.toggle("can-next", chipsEl.scrollLeft < max - 2);
    }
    chipsEl.addEventListener("scroll", chipEdges, { passive: true });
    chipbar.addEventListener("click", function (e) {
      var nav = e.target.closest("[data-chipnav]");
      if (nav) chipsEl.scrollBy({ left: Number(nav.dataset.chipnav) * chipsEl.clientWidth * 0.7, behavior: reducedMotion ? "auto" : "smooth" });
    });
    chipsEl.addEventListener("wheel", function (e) {
      if (chipsEl.scrollWidth <= chipsEl.clientWidth) return;
      var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      e.preventDefault(); chipsEl.scrollLeft += d;
    }, { passive: false });
    var drag = null, suppressClick = false;
    chipsEl.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button === 0) drag = { x: e.clientX, left: chipsEl.scrollLeft, moved: false }; });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) { drag.moved = true; chipsEl.classList.add("is-dragging"); }
      if (drag.moved) chipsEl.scrollLeft = drag.left - dx;
    });
    window.addEventListener("pointerup", function () {
      if (drag && drag.moved) { suppressClick = true; setTimeout(function () { suppressClick = false; chipsEl.classList.remove("is-dragging"); }, 0); }
      drag = null;
    });
    window.addEventListener("resize", chipEdges);
    chipsEl.addEventListener("click", function (e) {
      if (suppressClick) return; // the end of a drag is not a click
      var b = e.target.closest(".azc-chip"); if (b && b._chip) runChip(b._chip);
    });
    $(".azc-side").addEventListener("click", function (e) {
      var t = e.target.closest(".azc-sidetopic"); if (t) { setTopic(t.dataset.topic); return; }
      var a = e.target.closest("[data-azc-act]"); if (a) { act(a.dataset.azcAct); return; }
      var g = e.target.closest("[data-azc-go]"); if (g) navigate(g.dataset.azcGo);
    });
    $(".azc-topics").addEventListener("click", function (e) { var b = e.target.closest(".azc-topic"); if (b) setTopic(b.dataset.topic); });
    log.addEventListener("click", function (e) {
      var card = e.target.closest(".azc-tcard"); if (card) { setTopic(card.dataset.topic); return; }
      var h = e.target.closest(".azc-note__hex, .azc-ava"); if (h) fx.burst(point(h), 24);
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; send(v); });

    // ---------------------------------------------------------------- open / close
    function intro() {
      started = true;
      var first = !store.get(SEEN_KEY);
      store.set(SEEN_KEY, "1");
      document.documentElement.classList.remove("azc-unseen");
      sys(first ? "Connected · Azad AI" : "Welcome back · Azad AI");
      say({ text: first ? D.INTRO_FIRST : D.INTRO_BACK, chips: D.INTRO_CHIPS, fx: first ? "spark" : undefined });
    }
    function show() {
      if (open) return;
      open = true;
      opener = document.activeElement;
      // a tooltip on the header button would otherwise stay on top of the chat
      document.querySelectorAll("[data-azc-open] [data-bs-toggle='tooltip'], [data-azc-open][data-bs-toggle='tooltip']").forEach(function (el) {
        var tip = window.bootstrap && bootstrap.Tooltip && bootstrap.Tooltip.getInstance(el); if (tip) tip.hide();
      });
      panel.hidden = false;
      root.classList.add("is-open");
      document.documentElement.classList.add("azc-lock");
      document.querySelectorAll("[data-azc-open]").forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
      requestAnimationFrame(function () { panel.classList.add("is-in"); });
      if (!started) intro();
      setTimeout(function () { input.focus({ preventScroll: true }); }, isPhone() ? 400 : 320);
      track("chat_open", { topic: topic.id });
    }
    function close() {
      if (!open) return;
      open = false;
      panel.classList.remove("is-in");
      root.classList.remove("is-open");
      document.documentElement.classList.remove("azc-lock");
      document.querySelectorAll("[data-azc-open]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      setTimeout(function () { if (!open) panel.hidden = true; }, 280);
      if (opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true });
    }
    function reset() {
      log.innerHTML = ""; setChips([]); queue.length = 0;
      topic = HOME; applyTheme(HOME); store.set(TOPIC_KEY, "home");
      sys("Fresh start · Azad AI");
      say({ text: ["All clean! 🧹 What would you like to know?"], chips: D.INTRO_CHIPS });
    }

    // open from the header button (and any other [data-azc-open]), the right-click card, or a #ask link
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-azc-open]");
      if (!b) return;
      e.preventDefault(); show();
    });
    document.addEventListener("az:chat-open", function () { setTimeout(show, 60); });
    $(".azc-backdrop").addEventListener("click", close);
    panel.addEventListener("click", function (e) {
      var b = e.target.closest("[data-azc]"); if (!b) return;
      if (b.dataset.azc === "close") close();
      else if (b.dataset.azc === "reset") reset();
    });
    document.addEventListener("keydown", function (e) {
      if (!open) return;
      if (e.key === "Escape") {
        // Escape over the right-click card closes only the card
        var cx = document.querySelector("[data-cx]");
        if (cx && !cx.hidden) return;
        e.preventDefault(); close(); return;
      }
      // keep keyboard focus inside the dialog
      if (e.key === "Tab") {
        var f = [].slice.call(panel.querySelectorAll("button:not([disabled]):not([tabindex='-1']), input, a[href]")).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        var firstEl = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
      }
    });

    // restore the last topic (silently)
    applyTheme(HOME);
    var saved = store.get(TOPIC_KEY);
    if (saved && saved !== "home") setTopic(saved, { silent: true });
    if (!store.get(SEEN_KEY)) document.documentElement.classList.add("azc-unseen");

    // links from other pages: …/#ask-azad opens the chat, …/#pills-products opens that tab on the home page
    function fromHash() {
      var h = location.hash;
      if (h === "#ask-azad") { show(); history.replaceState(null, "", location.pathname + location.search); }
      else if (/^#pills-[\w-]+$/.test(h) && document.getElementById(h.slice(1))) setTimeout(function () { activateTab(h.slice(7)); }, 400);
    }
    if (document.readyState === "complete") fromHash(); else window.addEventListener("load", function () { setTimeout(fromHash, 300); });
    window.addEventListener("hashchange", function () { if (location.hash === "#ask-azad") fromHash(); });

    window.AZChat = { open: show, close: close, send: send, setTopic: setTopic, answer: answer };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
