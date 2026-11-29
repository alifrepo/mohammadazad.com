/*!
 * card-hover-border.js — lift each work/product/template/lab card's own accent colour
 * (--wk-accent / --wk-accent-2, set on the inner .wk-live) up onto the card <a> and tag it
 * .wk-card, so CSS can animate the Alfuix border ring in that card's own theme on hover.
 */
(function () {
  "use strict";
  var lives = document.querySelectorAll(".wk-live");
  for (var i = 0; i < lives.length; i++) {
    var live = lives[i];
    var card = live.closest("a");
    if (!card) continue;
    var acc = live.style.getPropertyValue("--wk-accent").trim();
    var acc2 = live.style.getPropertyValue("--wk-accent-2").trim();
    if (!acc) acc = getComputedStyle(live).getPropertyValue("--wk-accent").trim();
    if (!acc2) acc2 = getComputedStyle(live).getPropertyValue("--wk-accent-2").trim();
    if (acc) card.style.setProperty("--wk-accent", acc);
    if (acc2) card.style.setProperty("--wk-accent-2", acc2);
    card.classList.add("wk-card");
  }
})();
