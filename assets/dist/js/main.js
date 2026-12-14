// Smooth scrolling for mobile bottom nav
document.querySelectorAll('.mobile-bottom-nav .nav-link').forEach(link => {
    link.addEventListener('click', function(e) {
        document.querySelectorAll('.mobile-bottom-nav .nav-link').forEach(nav => {
            nav.classList.remove('active');
        });
        this.classList.add('active');

        const targetId = this.getAttribute('href');
        const targetSection = document.querySelector(targetId);
        
        if (targetSection) {
            targetSection.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Update active tab on scroll
function updateActiveNavOnScroll() {
    if (window.innerWidth >= 992) return;

    const sections = ['#pills-my-work', '#pills-products', '#pills-templates', '#pills-labs', '#pills-awards'];
    let current = '#pills-my-work';

    for (let id of sections) {
        const section = document.querySelector(id);
        if (section && window.scrollY >= section.offsetTop - 0) {
            current = id;
        }
    }

    document.querySelectorAll('.mobile-bottom-nav .nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === current) {
            link.classList.add('active');
        }
    });
}

window.addEventListener('scroll', updateActiveNavOnScroll);
window.addEventListener('resize', updateActiveNavOnScroll);

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    if (window.innerWidth < 992) {
        updateActiveNavOnScroll();
    }
});


// loader — real, monotonic page-load progress (no fake looping)
(function () {
  const loader = document.getElementById('fui-global-loader');
  if (!loader) return;

  const fill = loader.querySelector('.fui-small-fill');
  const pctEl = loader.querySelector('.fui-pct');
  const statusEl = loader.querySelector('.fui-status-text');

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let target = 6;     // real target driven by load events
  let shown = 0;      // eased value actually displayed
  let pageDone = false;
  let dismissed = false;

  // Status text reflects the real phase of the load
  function statusFor(p) {
    if (p >= 99.5) return 'launch ready';
    if (p >= 75) return 'finalising experience';
    if (p >= 45) return 'rendering portfolio';
    if (p >= 15) return 'loading assets';
    return 'initialising systems';
  }

  // Recompute the real target from document readiness + image progress
  function recalc() {
    if (pageDone) { target = 100; return; } // page fully loaded -> go to 100%

    let base = 10;
    if (document.readyState === 'interactive') base = 40;
    if (document.readyState === 'complete') base = 92;

    const imgs = Array.from(document.images);
    if (imgs.length) {
      const loaded = imgs.filter((i) => i.complete).length;
      // images span the 40%..90% band of the bar
      base = Math.max(base, 40 + (loaded / imgs.length) * 50);
    }

    // don't claim 100% until window 'load' (or the safety net) fires
    target = Math.max(target, Math.min(95, base));
  }

  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    if (fill) fill.style.width = '100%';
    if (pctEl) pctEl.textContent = '100%';
    if (statusEl) statusEl.textContent = 'launch ready';
    loader.setAttribute('aria-busy', 'false');
    loader.classList.add('fui-loaded');
    loader.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'visibility' && loader.parentNode) loader.remove();
    });
    // safety fallback in case transitionend never fires
    setTimeout(() => { if (loader.parentNode) loader.remove(); }, 1400);
  }

  function render() {
    shown += (target - shown) * (prefersReduced ? 1 : 0.1);
    if (target - shown < 0.4) shown = target;

    const p = Math.min(100, shown);
    if (fill) fill.style.width = p + '%';
    if (pctEl) pctEl.textContent = Math.round(p) + '%';
    if (statusEl) statusEl.textContent = statusFor(p);

    if (pageDone && p >= 99.5) { dismiss(); return; }
    requestAnimationFrame(render);
  }

  // Wire real load signals
  Array.from(document.images).forEach((img) => {
    if (!img.complete) {
      img.addEventListener('load', recalc, { once: true });
      img.addEventListener('error', recalc, { once: true });
    }
  });
  document.addEventListener('readystatechange', recalc);
  window.addEventListener('load', () => { pageDone = true; recalc(); });

  // Safety net: never let a hung/blocked third-party resource trap the loader.
  // If the window 'load' event hasn't fired within this window, finish anyway.
  setTimeout(() => { if (!pageDone) { pageDone = true; recalc(); } }, 8000);

  recalc();
  requestAnimationFrame(render);
})();

// "Explore" list: on desktop it switches the tab; on mobile (all tabs stacked) it scrolls to it
document.querySelectorAll('[data-wk-tab]').forEach(link => {
    link.addEventListener('click', function(e) {
        const btn = document.querySelector(this.dataset.wkTab);
        if (!btn || window.innerWidth < 992 || typeof bootstrap === 'undefined') return;
        e.preventDefault();
        bootstrap.Tab.getOrCreateInstance(btn).show();
    });
});
document.querySelectorAll('#pills-tab [data-bs-toggle="pill"]').forEach(btn => {
    btn.addEventListener('shown.bs.tab', () => {
        document.querySelectorAll('[data-wk-tab]').forEach(link => {
            link.classList.toggle('text-primary', link.dataset.wkTab === '#' + btn.id);
        });
    });
});


// Open a tab from the address (index.html#pills-products …), e.g. from the side nav on the other pages
(function () {
    const open = () => {
        const id = location.hash;
        if (!/^#pills-(my-work|products|templates|labs|awards)$/.test(id)) return;
        const btn = document.querySelector(id + '-tab');
        if (window.innerWidth >= 992 && btn && typeof bootstrap !== 'undefined') {
            bootstrap.Tab.getOrCreateInstance(btn).show();
        } else {
            const pane = document.querySelector(id);
            if (pane) pane.scrollIntoView({ block: 'start' });
        }
    };
    window.addEventListener('load', () => setTimeout(open, 50));
    window.addEventListener('hashchange', open);
})();
