/*!
 * Custom right-click navigation — replaces the browser context menu with a themed "Quick actions" card
 * listing the site's main destinations. The card follows the current theme (light card in the light theme,
 * dark card in the dark theme) and carries the same animated, clipped primary border as the theme popup.
 * Links are worked out from this script's own path, so one file serves every page.
 * "Ask Azad AI" opens the chat (az-chat.js) in place, or on the home page via #ask-azad where the chat isn't loaded.
 *
 * Add to a page: <link rel="stylesheet" href="…/assets/dist/css/context-nav.css"> in the head and
 * <script src="…/assets/dist/js/context-nav.js" defer></script> before </body>.
 *
 * © 2026 Mohammad Azad
 */
(function () {
  "use strict";
  if (document.querySelector("[data-cx]")) return;
  var me = document.currentScript || document.querySelector('script[src*="context-nav.js"]');
  if (!me) return;
  var root = me.getAttribute("src").replace(/assets\/dist\/js\/context-nav\.js.*$/, "");
  var home = root || "./";

  // which item is "you are here". Home & Work share the home page, so only Home lights up there.
  // Résumé (PDF) and Get in touch (mailto) are never "active".
  var page = location.pathname.replace(/\\/g, "/");
  var current = "";
  if (/about\.html$/i.test(page)) current = "about";
  else if (page.indexOf("/portfolio/") > -1) current = "work";
  else if (root === "") current = "home"; // site root (and not about.html, handled above)

  // above the divider
  var ITEMS = [
    ["home", "bi-house", "Home", home],
    ["work", "bi-columns-gap", "Work", home + "#pills-my-work"],
    ["about", "bi-person", "About", root + "about.html"],
    // Azad AI chat: opens in place where az-chat.js is loaded, otherwise goes to the home page and opens it there (#ask-azad)
    ["chat", "bi-chat-square-dots", "Ask Azad AI", home + "#ask-azad"],
    ["contact", "bi-chat-dots", "Get in touch", "mailto:iazad@outlook.com"]
  ];
  // below the divider
  var BELOW = [
    ["resume", "bi-file-earmark-text", "Résumé", root + "assets/img/Resume-Senior-Product-Designer-Mohammad-Azad.pdf"]
  ];

  var row = function (key, icon, label, href) {
    var ext = /\.pdf$|^mailto:/.test(href);
    var on = key === current;
    // the page's default hexagon (same inlay + border as the side nav / theme toggle); active fills it in
    var hexCls = on
      ? "al-inlay-bg-primary al-hexa-border al-border-2 al-border-primary text-dark"
      : "al-inlay-bg-primary-25 al-hexa-border al-border-2 al-border-primary-25 text-primary";
    return '<li><a href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ' class="cx-link al-corner al-ts-8 al-be-8' + (on ? " is-active" : "") + '"' + (on ? ' aria-current="page"' : "") + '>' +
      '<span class="cx-ico d-inline-flex al-flex-center al-hexa al-hexa-inlay al-inlay-5 ' + hexCls + ' flex-shrink-0"><i class="bi ' + icon + ' position-relative"></i></span>' +
      '<span class="cx-label">' + label + '</span><i class="bi bi-chevron-right cx-arrow"></i></a></li>';
  };
  var rows = function (list) { return list.map(function (it) { return row(it[0], it[1], it[2], it[3]); }).join(""); };

  var menu = document.createElement("div");
  menu.className = "cx-menu";
  menu.setAttribute("data-cx", "");
  menu.hidden = true;
  menu.innerHTML =
    '<div class="cx-card al-corner al-ts-16 al-be-16 al-border al-border-2" role="menu" aria-label="Quick actions">' +
      '<div class="cx-head"><span class="cx-head-txt">Quick actions</span><span class="cx-head-line"></span></div>' +
      '<ul class="cx-list al-list-none p-0 m-0">' + rows(ITEMS) + '</ul>' +
      '<div class="cx-div"></div>' +
      '<ul class="cx-list al-list-none p-0 m-0">' + rows(BELOW) + '</ul>' +
      '<div class="cx-div"></div>' +
      '<div class="cx-foot">mohammadazad.com</div>' +
    '</div>';
  document.body.appendChild(menu);
  var card = menu.querySelector(".cx-card");

  function openAt(x, y) {
    menu.hidden = false;
    menu.classList.remove("is-open");
    // measure then clamp into the viewport
    card.style.left = "0px"; card.style.top = "0px";
    var r = card.getBoundingClientRect();
    var pad = 10;
    var left = Math.min(x, window.innerWidth - r.width - pad);
    var top = Math.min(y, window.innerHeight - r.height - pad);
    card.style.left = Math.max(pad, left) + "px";
    card.style.top = Math.max(pad, top) + "px";
    // grow from the pointer corner
    card.style.transformOrigin = (x > left + r.width / 2 ? "right" : "left") + " " + (y > top + r.height / 2 ? "bottom" : "top");
    requestAnimationFrame(function () { menu.classList.add("is-open"); });
  }
  function hide() { if (menu.hidden) return; menu.classList.remove("is-open"); setTimeout(function () { menu.hidden = true; }, 180); }

  document.addEventListener("contextmenu", function (e) {
    // let people still reach the native menu over media / inputs / links with a modifier
    if (e.shiftKey || e.ctrlKey) return;
    var t = e.target;
    if (t.closest && t.closest("input, textarea, [contenteditable], audio, video, canvas")) return;
    e.preventDefault();
    openAt(e.clientX, e.clientY);
  });
  document.addEventListener("pointerdown", function (e) { if (!menu.hidden && !e.target.closest(".cx-card")) hide(); });
  window.addEventListener("blur", hide);
  window.addEventListener("scroll", hide, { passive: true });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  menu.addEventListener("click", function (e) {
    var link = e.target.closest(".cx-link");
    if (!link) return;
    if (/#ask-azad$/.test(link.getAttribute("href")) && window.AZChat) { e.preventDefault(); window.AZChat.open(); }
    hide();
  });
})();
