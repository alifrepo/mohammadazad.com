(() => {
  const HOLD_MS = 800, DRAW_WAIT = 3e3, boot = document.getElementById("boot"), cyLoader = document.getElementById("loader");
  const icon = boot.querySelector(".ab-burj-icon");
  window.burjIcon = () => icon.cloneNode(true);
  cyLoader.prepend(window.burjIcon());
  const painted = () => new Promise((r => document.hidden ? r() : requestAnimationFrame((() => requestAnimationFrame(r)))));
  window.loaderDrawn = el => Promise.race([ Promise.all((el.getAnimations ? el.getAnimations({
    subtree: true
  }) : []).filter((a => a.effect && a.effect.getComputedTiming().iterations !== Infinity)).map((a => a.finished))).catch((() => {})), new Promise((r => setTimeout(r, DRAW_WAIT))) ]).then(painted).then((() => new Promise((r => setTimeout(r, HOLD_MS)))));
  window.hideLoader = el => {
    el.classList.add("ab-done");
    setTimeout((() => {
      el.classList.remove("ab-on", "ab-done");
      if (el === cyLoader) document.documentElement.classList.remove("ab-cyber-boot");
    }), 650);
  };
  let done = false;
  window.bootDone = () => {
    if (done) return;
    done = true;
    const el = document.documentElement.classList.contains("ab-cyber-boot") ? cyLoader : boot;
    window.loaderDrawn(el).then((() => {
      window.hideLoader(el);
      setTimeout((() => boot.remove()), 700);
    }));
  };
  window.addEventListener("error", window.bootDone);
  setTimeout(window.bootDone, 25e3);
})();