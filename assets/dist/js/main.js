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


// loader
  const FUI_MIN_LOAD_TIME = 1500; 
  const fuiStartTime = Date.now();

  window.addEventListener('load', () => {
    const elapsedTime = Date.now() - fuiStartTime;
    const delay = Math.max(0, FUI_MIN_LOAD_TIME - elapsedTime);

    setTimeout(() => {
      const loader = document.getElementById('fui-global-loader');
      if (loader) {
        loader.setAttribute('aria-busy', 'false');
        loader.classList.add('fui-loaded');
        
        loader.addEventListener('transitionend', (e) => {
          if (e.propertyName === 'visibility') {
            loader.remove();
          }
        });
      }
    }, delay);
  });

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
