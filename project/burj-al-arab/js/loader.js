// PAGE LOADERS: #boot (Classic), or #loader (Cyber) when the page is reloaded in Cyber mode (html.cyber-boot). Both
// show the same Burj Al Arab drawing, copied from #boot into #loader here.
//   loaderDrawn(el): resolves once a loader's build has finished (every finite animation in it: the rise, scan line and
//     Cyber progress bar, not the endless breathing and dots; at most DRAW_WAIT ms) and has been on screen for HOLD_MS
//     (counted from the first frame painted after it finished, since a busy page can paint it late).
//   hideLoader(el): fades a loader out.
//   bootDone(): called once the 3D scene has drawn its first frames; it also runs after an uncaught error or 25 s at
//     most, so a failed download never leaves the loader up. The page loader then waits for its drawing and fades.
(() => {
  const HOLD_MS = 800, DRAW_WAIT = 3000, boot = document.getElementById('boot'), cyLoader = document.getElementById('loader');
  // burjIcon(): a fresh copy of the icon (for the Cyber screen here and the intro, in the main script)
  const icon = boot.querySelector('.ab-burj-icon');
  window.burjIcon = () => icon.cloneNode(true);
  cyLoader.prepend(window.burjIcon());
  const painted = () => new Promise((r) => (document.hidden ? r() : requestAnimationFrame(() => requestAnimationFrame(r))));
  window.loaderDrawn = (el) => Promise.race([
    Promise.all((el.getAnimations ? el.getAnimations({ subtree: true }) : [])
      .filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished)).catch(() => {}),
    new Promise((r) => setTimeout(r, DRAW_WAIT)),
  ]).then(painted).then(() => new Promise((r) => setTimeout(r, HOLD_MS)));
  window.hideLoader = (el) => {
    el.classList.add('ab-done');
    setTimeout(() => {
      el.classList.remove('ab-on', 'ab-done');
      if (el === cyLoader) document.documentElement.classList.remove('ab-cyber-boot');
    }, 650);
  };
  let done = false;
  window.bootDone = () => {
    if (done) return;
    done = true;
    const el = document.documentElement.classList.contains('ab-cyber-boot') ? cyLoader : boot;
    window.loaderDrawn(el).then(() => {
      window.hideLoader(el);
      setTimeout(() => boot.remove(), 700);
    });
  };
  window.addEventListener('error', window.bootDone);
  setTimeout(window.bootDone, 25000);
})();
