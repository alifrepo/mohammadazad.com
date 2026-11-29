# Inside the Burj Al Arab – Interactive 3D Scroll Story Case Study

> Inside the Burj Al Arab (برج العرب) is an interactive, scroll-driven 3D story of Dubai's sail-shaped hotel, built by Mohammad Azad as a personal showcase: not a product, and not affiliated with Jumeirah or the Burj Al Arab. One camera flies through 43 stops, from a turning globe to a helicopter landing on the helipad. The hotel, its interiors, the coast and the wildlife are all built in code with three.js: there is no 3D model file.

- Web page: https://mohammadazad.com/labs/burj-al-arab/
- Type: case study of a personal showcase (interactive 3D web story)
- Role: concept, design & front-end
- Built with: three.js 0.170, plain JavaScript, Bootstrap 5.3, Alfuix
- Runs on: any WebGL browser, phone to 4K · Year: 2026
- Languages: English and Arabic (a right-to-left edition generated from the English page)

| Key fact | Value |
| --- | --- |
| Camera stops | 43, globe to helipad |
| 3D model files | 0: the hotel is code (`createBurjAlArab()`, a 972-line module) |
| Modes | 2: Classic and Cyber |
| Languages | 2: English and Arabic |

## 01 – The brief: a building, told in one scroll

I wanted to see whether a single web page could do what a documentary does: start in space, land on a building and walk you through it, with the scroll bar as the only control. The reference was Google Arts & Culture's *Meroë* story. The subject was the Burj Al Arab, because its sail is one of the most recognisable shapes on Earth.

- **Challenge, a documentary in a web page:** go from orbit to a single room without a cut, keep the subject clear of the text on a phone and on a 4K screen, and load no 3D files.
- **Approach, build it all in code:** the hotel, its interiors, the coast and the wildlife are made from three.js primitives, and the scroll position drives one camera through 43 hand-placed shots.
- **Outcome, a static site that flies:** just HTML, CSS and JavaScript, with Classic and Cyber modes, an Arabic edition, a narrated tour, free 3D exploration and a .glb export.

## 02 – The journey: forty-three stops, orbit to helipad

Each stop is a camera shot that rests while you read its text, then glides to the next as you scroll. The six parts of the flight:

1. **From orbit to the Gulf (stops 1–4):** a turning Earth, then the UAE, Dubai and the coast. The camera is solved so each place lands exactly below the text, and the last zoom closes in on its target without swinging across the globe.
2. **The sail on the Gulf (stops 5–7):** 321 metres of sail on its own island, framed to fill the space the text leaves free, whatever the shape of the screen.
3. **The building, x-rayed (stops 8–17):** the island and its 230 foundation piles, the spine, the exoskeleton, the sail and the helipad, each brought forward while the rest of the model ghosts away.
4. **Lobby, atrium & Al Mahara (stops 18–31):** in through the entrance, past the reception and the lifts to the fountain and the atrium, then down a gold passage to the restaurant's aquarium, where tetras school through planted tanks.
5. **The Royal Suite (stops 32–40):** red, gold and brown rooms with doors that swing open as you scroll: the majlis with a live web page on its TV, the dining room, the bedroom and the bath, then out through the window.
6. **Golden hour & the helipad (stops 41–43):** out over the Gulf with gulls and dolphins, a golden-hour turn back to the whole hotel, and a helicopter that lands on the helipad as the story ends.

## 03 – Under the hood: no model files, the hotel is code

One 972-line module builds the hotel. One object places the 43 cameras. One small function turns the scroll position into a camera move.

```js
// the whole hotel, in metres, +Y up
const hotel = createBurjAlArab({ mastTop: 321, roofHeight: 195, sailPanels: 13, props: false });
scene.add(hotel); // a THREE.Group of named parts

// chapters.js: one entry per <section id>, where the camera rests
overview: { bg: 'sky', layout: 'center', cam: { target: V(0, 60, 10), dir: V(0.42, 0.62, 0.66), dist: 980 } },

// scroll-story.js: rest for the first and last quarter between two stops
const e = smooth((t - 0.25) / 0.5);
```

- **One canvas, 43 shots:** the text sections are transparent over one fixed WebGL canvas. Only the current space (globe, outside, atrium, Al Mahara, suite) is drawn.
- **Framed for any screen:** each shot knows how big its subject is and moves the camera so it fills the space beside or above the text, from a phone to a 4K monitor.
- **Tested like a product:** 13 automated tests check the model against references (roof about 200 m, arches meeting about 266 m, spire 321 m), its draw calls and its clean-up.

## 04 – Classic | Cyber: one story, two moods

Cyber mode turns the hotel, rooms and globe into solid dark shapes with a thin neon rim, shows a telemetry HUD, and swaps the sea for a field of slow particles. The Arabic edition (داخل برج العرب) is generated from the English page and a dictionary, so it never drifts out of date; the layout mirrors right to left, and letter-spacing is removed so the Arabic letters still join.

## 05 – What I learned: four problems, four fixes

| Problem | Fix |
| --- | --- |
| The camera swung through walls when blending aim, direction and distance separately indoors | Indoors the camera walks in a straight line with its aim trailing (`walk: true`); between rooms the aim turns early (`walk: 'lead'`) |
| Cyber mode washed out: glowing wireframes with bloom blurred into a haze | Solid dark bodies with a thin fresnel rim and faint edge lines, no bloom |
| The loader froze while the scene was built on the main thread | The build pauses for a frame between big blocks; the loader animates only transform and opacity |
| Arabic fell apart: wide letter-spacing broke the joins between letters | Letter-spacing 0 on the Arabic page; tracking only on text marked as English |

## Fly in yourself

Scroll from orbit to the helipad, take the narrated tour, or explore the model freely. Best on a laptop or desktop; it works on phones too. All images on the case-study page are renders from the 3D story.

## 06 – Meet the maker: one designer, globe to helipad

I'm Mohammad Azad, a Senior UI/UX Designer, Product Designer, UI Developer and UI Engineer. I designed and built Inside the Burj Al Arab end to end: the storyboard of 43 shots, the look of both modes, the hotel modelled in code and the page that carries it. It's the work I enjoy most, where a design decision and an engineering decision are the same decision.

- **UI/UX Designer:** drew the page around the 3D (cut-corner text cards, the section rail and the Classic | Cyber switch), designed Cyber mode's HUD (telemetry, controls and a status bar), and mirrored every layout right to left for the Arabic edition.
- **Product Designer:** storyboarded 43 stops from a turning globe to the helipad, held one rule (no 3D files, everything built in code), and added a narrated tour and a free Explore in 3D mode for people who'd rather not scroll.
- **UI Developer:** built the page in plain HTML, CSS and JavaScript with Bootstrap and Alfuix, generated the Arabic page from the English one with a small build script, and folded the story cards to short hints on phones so the 3D stays in view.
- **UI Engineer:** modelled the hotel and its rooms in three.js part by part, wrote the scroll-to-camera system that fits each shot to any screen, and covered the model with 13 automated tests and a .glb export.

### References & credits

Personal showcase, not a product, and not affiliated with Jumeirah. Every image on this page is a capture from the story. The full list of sources is at the end of the story: https://mohammadazad.com/labs/burj-al-arab/demo/#credits

- three.js 0.170, the 3D library the story runs on: https://threejs.org/
- ECharts world map, country outlines on the turning globe: https://github.com/apache/echarts
- Tidewater by dgreenheck, the look of the sky and the clear sea: https://github.com/dgreenheck/tidewater
- Cyber Ocean, the look of Cyber mode's sea and holograms: https://cyber-ocean.vercel.app/
- Wikipedia, the hotel's facts and figures: https://en.wikipedia.org/wiki/Burj_Al_Arab
- Designing Buildings Wiki, how the hotel was designed and built: https://www.designingbuildings.co.uk/wiki/Burj_al_Arab,_Dubai
- Alfuix, my own CSS toolkit, for the cut corners: https://mohammadazad.com/product/alfuix/
- GSAP, this page's scroll motion: https://gsap.com/

## Links

- Mohammad Azad, portfolio: https://mohammadazad.com/
- LinkedIn: https://www.linkedin.com/in/mohammad-azad
- Dribbble: https://dribbble.com/mohammad-azad
- Behance: https://www.behance.net/iazad
- Contact: iazad@outlook.com
