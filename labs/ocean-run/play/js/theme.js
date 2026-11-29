/* Ocean Run · theme state. Classic = realistic ocean, Cyber = the original neon tunnel. */
const THEME_KEY = 'or_theme';
let THEME = (() => { try { return localStorage.getItem(THEME_KEY) == 'cyber' ? 'cyber' : 'classic' } catch (e) { return 'classic' } })();
const isClassic = () => THEME == 'classic';
function saveTheme() { try { localStorage.setItem(THEME_KEY, THEME) } catch (e) {} }
document.documentElement.dataset.theme = THEME; // loaded in <head>, so the page paints in the saved theme
// the tab icon follows the theme too (img/favicon-classic.svg, img/favicon-cyber.svg)
function setFavicon() { const l = document.getElementById('favicon'); if (l) l.href = 'img/favicon-' + THEME + '.svg' }
setFavicon();

// Colours for the 2D canvas drawings (route maps, minimap); Cyber takes its line colour from the track.
const INK = {
  classic: {line: '#c9a86a', glow: 'rgba(201,168,106,.55)', dot: '#f6efe2', start: '#e8d3a2', grid: 'rgba(201,168,106,.10)'},
  cyber: {line: null, glow: null, dot: null, start: '#ffd23a', grid: 'rgba(0,240,255,.08)'}
};
const hex = c => '#' + c.toString(16).padStart(6, '0');
const rgb = a => 'rgb(' + a.map(v => v * 255 | 0) + ')';
const titleCase = s => s.toLowerCase().replace(/\b[a-z]/g, m => m.toUpperCase());
