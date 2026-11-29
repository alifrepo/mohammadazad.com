/*!
 * Site side nav (all internal pages of mohammadazad.com)
 * Builds a collapsed nav on the left edge; the arrow tab slides it in. Shapes are Alfuix (al-corner, al-hexa);
 * assets/dist/css/side-nav.css only positions it and moves it.
 * Add to a page: <link rel="stylesheet" href="…/assets/dist/css/side-nav.css"> in the head and
 * <script src="…/assets/dist/js/side-nav.js" defer></script> before </body>. Links are worked out from the script's own path.
 *
 * © 2026 Mohammad Azad
 */
(function () {
  'use strict';

  const me = document.currentScript || document.querySelector('script[src*="side-nav.js"]');
  if (!me || document.querySelector('[data-sn]')) return;
  // site root, relative to this page (e.g. "" for about.html, "../../" for a case study)
  const root = me.getAttribute('src').replace(/assets\/dist\/js\/side-nav\.js.*$/, '');
  const page = location.pathname.replace(/\\/g, '/');

  // which item is "you are here", from the folder the page lives in
  let current = '';
  if (/\/about\.html$/.test(page)) current = 'about';
  else if (page.indexOf('/product/') > -1) current = 'products';
  else if (page.indexOf('/templates/') > -1) current = 'templates';
  else if (page.indexOf('/labs/') > -1) current = 'labs';
  else if (page.indexOf('/portfolio/') > -1) current = 'work';

  const ITEMS = [
    ['home', 'bi-house', 'Home', (root || './')],
    // Azad AI chat (az-chat.js): opens in place; where the chat isn't loaded, the home page opens it (#ask-azad)
    ['chat', 'bi-chat-square-dots', 'Ask Azad AI', (root || './') + '#ask-azad'],
    ['about', 'bi-person', 'About me', root + 'about.html'],
    ['work', 'bi-columns-gap', 'Work', (root || './') + '#pills-my-work'],
    ['products', 'bi-box', 'Products', (root || './') + '#pills-products'],
    ['templates', 'bi-layout-text-window', 'Templates', (root || './') + '#pills-templates'],
    ['labs', 'bi-stars', 'Labs', (root || './') + '#pills-labs'],
    ['awards', 'bi-award', 'Awards', (root || './') + '#pills-awards'],
    ['contact', 'bi-envelope', 'Get In Touch', 'mailto:iazad@outlook.com'],
  ];

  const item = ([key, icon, label, href]) => {
    const on = key === current;
    return `<li>
        <a href="${href}"${key === 'chat' ? ' data-azc-open aria-controls="azc-panel"' : ''} class="sn-link d-flex align-items-center gap-3 al-fs-14 text-decoration-none ${on ? 'text-primary' : 'text-white al-hover-text-primary'}"${on ? ' aria-current="page"' : ''}>
          <span class="d-inline-flex al-flex-center al-w-40 al-hexa al-hexa-inlay al-inlay-5 ${on ? 'al-inlay-bg-primary al-hexa-border al-border-2 al-border-primary text-dark' : 'al-inlay-bg-primary-25 al-hexa-border al-border-2 al-border-primary-25 text-primary'} flex-shrink-0">
            <i class="bi ${icon} position-relative"></i>
          </span>
          <span class="sn-label text-nowrap">${label}</span>
        </a>
      </li>`;
  };

  const nav = document.createElement('nav');
  nav.className = 'sn d-flex align-items-center';
  nav.setAttribute('data-sn', '');
  nav.setAttribute('aria-label', 'Site');
  nav.innerHTML = `
    <div class="sn-panel al-corner al-te-32 al-be-32 al-border al-border-2 al-border-primary-50 bg-body bg-opacity-75 al-backdrop-blur-16 py-4 ps-3 pe-4" id="snPanel">
      <ul class="al-list-none p-0 m-0 d-flex flex-column gap-2">${ITEMS.map(item).join('')}</ul>
    </div>
    <button type="button" class="sn-toggle btn p-0 border-0 rounded-0 d-inline-flex al-flex-center al-corner al-te-12 al-be-12 al-border al-border-2 al-border-primary-50 bg-body bg-opacity-75 al-backdrop-blur-16 text-primary" aria-controls="snPanel" aria-expanded="false" aria-label="Open site menu">
      <i class="bi bi-chevron-right"></i>
    </button>`;
  document.body.appendChild(nav);

  // a thin gradient line runs along the left edge above and below the tab, with a light travelling down it
  const rail = document.createElement('span');
  rail.className = 'sn-rail';
  rail.setAttribute('aria-hidden', 'true');
  document.body.appendChild(rail);

  const btn = nav.querySelector('.sn-toggle');
  const links = nav.querySelectorAll('.sn-link, .sn-panel a');
  const set = (open) => {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close site menu' : 'Open site menu');
    btn.querySelector('i').className = open ? 'bi bi-chevron-left' : 'bi bi-chevron-right';
    links.forEach((a) => (open ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')));
  };
  set(false);
  btn.addEventListener('click', () => set(!nav.classList.contains('is-open')));
  // the chat opens over the page, so fold the menu away first
  nav.addEventListener('click', (e) => { if (e.target.closest('[data-azc-open]')) set(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      set(false);
      btn.focus();
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (nav.classList.contains('is-open') && !nav.contains(e.target)) set(false);
  });
})();
