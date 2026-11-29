// Runs in <head> before the page is drawn: a reload in Cyber mode uses the Cyber loading screen (#loader) as the
// page loader instead of #boot (html.cyber-boot; see css/loader.css).
try { if (localStorage.getItem('burj-mode') === 'cyber') document.documentElement.classList.add('ab-cyber-boot'); } catch {}
