// Burj AI: knowledge for the chat (js/bchat.js). Pre-written answers only.
// Every fact here comes from this story's own pages (index.html: chapters, the finale, Helipad Moments, credits).
// Rules: never invent figures, prices or opening hours. If something isn't in the story, say so and point to the
// references or Jumeirah's own channels. This is an independent project, not affiliated with Jumeirah.
'use strict';

const BCHAT = (() => {
  // ---------------------------------------------------------------- the Concierge (default persona)
  // c / c2: Classic colours · cy / cy2: Cyber colours (the page's neon palette)
  const HOME = { id: 'home', name: 'The Concierge', short: 'Concierge', icon: '🛎️', c: '#E8A33D', c2: '#FFD9A0', cy: '#00E5FF', cy2: '#8FF5FF' };

  // ---------------------------------------------------------------- topics: the Concierge's knowledge, one per part of the
  // story (KogBee has a separate worker bee per module; here one Concierge answers everything)
  // go: the chapter (section id) the guide belongs to, used by "Show me on the page"
  const GUIDES = [
    {
      id: 'story', short: 'Dubai', name: 'Dubai & the UAE', icon: '🌍', go: 'uae',
      c: '#2BB3A3', c2: '#9AE6DC', cy: '#2CF5D8', cy2: '#A6FFF1',
      guide: 'Guide · Dubai & the UAE', job: 'fly you from the globe down to Jumeirah Beach',
      sub: 'Globe, Dubai Creek, Jumeirah',
      tagline: 'Where the story starts: a country, a city and a beach.',
      desc: 'The story opens on a turning globe, then flies down to the Emirates, Dubai and the island off Jumeirah Beach.',
      features: ['Seven emirates, united as one country in 1971', 'Dubai began as a pearling and trading port on Dubai Creek', 'Opened 1 December 1999, on its own island 280 m offshore', 'About 18 km south-west of Dubai Creek'],
      qa: [
        { k: ['uae', 'emirates', 'united arab emirates', 'country', '1971', 'seven emirates'], a: 'The **United Arab Emirates** are seven emirates on the south-eastern edge of the Arabian Peninsula, united as one country in **1971**.', chips: [{ label: '🌍 Show the UAE chapter', go: 'uae' }] },
        { k: ['dubai', 'creek', 'pearl', 'pearling', 'history', 'skyline', 'why built', 'landmark'], a: 'Dubai began as a small **pearling and trading port on Dubai Creek**. By the 1990s it was building a new skyline, and it wanted a **landmark the whole world would recognise**. That landmark became the Burj Al Arab.', chips: [{ label: 'Show the Dubai chapter', go: 'dubai' }] },
        { k: ['jumeirah', 'beach', 'where', 'location', 'located', 'address', 'offshore', 'island', 'bridge'], a: 'It stands off **Jumeirah Beach**, Dubai, on its **own island 280 metres offshore**, joined to the land by a **private bridge**. That\'s about **18 km south-west of Dubai Creek**, where the old city began.\nCoordinates: 25.1412°N 55.1853°E.', chips: [{ label: 'Show Jumeirah', go: 'jumeirah' }, { label: '🗺️ Google Maps ↗', href: 'https://www.google.com/maps/search/?api=1&query=Burj+Al+Arab' }] },
        { k: ['opened', 'open', 'opening', '1999', 'when', 'date', 'age', 'old'], a: 'The Burj Al Arab opened on **1 December 1999**. When it opened, it was the **tallest hotel in the world**, and it still claims to be the tallest all-suite hotel.', chips: [{ label: 'Show the opening', go: 'jumeirah' }] },
        { k: ['coast', 'distance', 'far', 'km', 'kilometres', 'kilometers'], a: 'The hotel rises from the sea about **18 kilometres south-west of Dubai Creek**, 280 metres off Jumeirah Beach. (In the 3D coast the distances are shortened.)', chips: [{ label: 'Fly in along the coast', go: 'dubaicoast' }] }
      ],
      fallback: ['That one\'s beyond my map 🌍', 'Hmm, my globe doesn\'t show that.']
    },
    {
      id: 'design', short: 'Architecture', name: 'Architecture', icon: '📐', go: 'design',
      c: '#E37400', c2: '#FFB370', cy: '#FFB300', cy2: '#FFD978',
      guide: 'Guide · Architecture', job: 'take you through the sail, the island and what holds it all up',
      sub: 'Sail, island, piles, steel',
      tagline: 'A sail on the Gulf, standing on sand.',
      desc: 'Architect Tom Wright of Atkins shaped the tower like a dhow\'s sail filled with wind. Here is how it stands up.',
      features: ['321 m tall; the glass walls stop at about 200 m', 'Island built in about 3 years', '230 concrete piles, 40 m deep, held by friction', 'Steel trusses 85 m long that move up to 5 cm a day'],
      qa: [
        { k: ['architect', 'tom wright', 'atkins', 'designed', 'designer', 'who designed'], a: 'Architect **Tom Wright of Atkins** shaped the tower like a **sail filled with wind**, the sail of a **dhow**, the traditional Arabian sailing boat.', chips: [{ label: '📐 Show the design', go: 'design' }] },
        { k: ['tall', 'height', 'high', 'metres', 'meters', 'how tall', '321'], a: 'It rises **321 metres**. The glass walls stop at about **200 metres**; above them the arches and a slender **spire** carry the silhouette on.', chips: [{ label: 'Show the height', go: 'design' }, { label: 'What holds it up?', ask: 'How does it stand on sand?' }] },
        { k: ['dhow', 'sail shape', 'shape', 'why sail', 'boat'], a: 'The shape is the sail of a **dhow**, the traditional Arabian sailing boat. The tower looks like a sail billowing on the Gulf.', chips: [{ label: 'Show the sail', go: 'overview' }] },
        { k: ['island', 'man made', 'artificial', 'reclaimed', 'honeycomb', 'waves'], a: 'Before the tower could rise, the sea had to become land. Building the **island took about three years**. Around the edge, **perforated concrete blocks in a honeycomb pattern** soak up the waves. It sits **280 m offshore**.', chips: [{ label: 'Show the island', go: 'island' }] },
        { k: ['foundation', 'sand', 'piles', 'pile', 'bedrock', 'friction', 'stand', 'holds it up', 'underground', 'seabed'], a: 'There\'s **no bedrock**, only sand. So the tower stands on a forest of **230 concrete piles**, each reaching **40 metres** into the seabed. With no rock to rest on, they hold it up **by friction**: the sand gripping their sides carries the weight.', chips: [{ label: 'Show the piles', go: 'foundation' }, { label: '40 m down', go: 'pileDepth' }] },
        { k: ['floors', 'storeys', 'stories', 'lifts', 'elevators', 'mast', 'spine', 'concrete', 'empty', 'unoccupied'], a: 'The two wings meet at the rear around a **concrete mast**.\n• **56 floors**, three of them below ground\n• **18 lifts**\n• **70,000 m³** of concrete\n• About **39%** of its height has no rooms at all', chips: [{ label: 'Show the mast', go: 'spine' }] },
        { k: ['steel', 'truss', 'trusses', 'arch', 'arches', 'frame', 'exoskeleton', 'move', 'expand', 'heat'], a: 'On each side a great **white arch** rises from the island to the mast. Steel **trusses 85 metres long** run across the glass; in all, about **9,000 tonnes** of steel. In the desert heat they can **move up to 5 cm a day**, so special linkage rods let them slide.', chips: [{ label: 'Show the steel frame', go: 'exoskeleton' }] },
        { k: ['fabric', 'ptfe', 'sail wall', 'front wall', 'facade', 'façade', 'glass fibre', 'lantern', 'lights', 'night', 'colours'], a: 'The front isn\'t glass: it\'s **two layers of PTFE-coated woven glass fibre**, held **60 cm apart**. By day they filter the heat and glare; at night the sail becomes a **giant lantern** washed in changing colours.', chips: [{ label: 'Show the fabric sail', go: 'sail' }] },
        { k: ['rooms', 'suites', 'how many rooms', 'room', 'duplex', '202', 'size'], a: 'There are **no ordinary rooms**: all **202 units are duplex suites**, from **169 m²** to the **780 m² Royal Suite**. They sit in the two wings, behind blue glass.', chips: [{ label: 'Show the suites', go: 'core' }, { label: '👑 Royal Suite', mod: 'royal' }] }
      ],
      fallback: ['That one isn\'t on my blueprints 📐', 'Hmm, my drawings don\'t cover that.']
    },
    {
      id: 'sky', short: 'Helipad', name: 'Helipad & sky', icon: '🚁', go: 'helipad',
      c: '#8B7CF6', c2: '#CBC2FF', cy: '#FF2FD6', cy2: '#FF9BEB',
      guide: 'Guide · Helipad & sky', job: 'show you the top: the helipad, Al Muntaha and the famous moments 210 m up',
      sub: 'Helipad, Al Muntaha, Moments',
      tagline: 'A stage in the sky.',
      desc: 'At the front of the roof, a helipad on an inverted steel cone. At the back, a restaurant cantilevered over the Gulf.',
      features: ['Helipad about 210 m up, ≈27 m across, by Rebecca Gernon', 'Al Muntaha restaurant, 200 m above the sea, on a 27 m cantilever', 'Tennis, golf, a Formula One car and a plane landing', 'Moments: 2004, 2005, 2013, 2021'],
      qa: [
        { k: ['helipad', 'helicopter', 'landing pad', 'roof', 'gernon', 'rebecca'], a: 'At the front of the roof, an **inverted steel cone** carries a helipad about **210 metres** above the ground, roughly **27 m** across. It was designed by **Rebecca Gernon** for guests arriving by helicopter.', chips: [{ label: '🚁 Show the helipad', go: 'helipad' }, { label: 'What happened up there?', ask: 'What famous moments happened on the helipad?' }] },
        { k: ['moments', 'famous', 'events', 'happened', 'stunt', 'stunts'], a: 'The helipad has hosted some unlikely guests:\n• **2004** · Tiger Woods drives golf balls out over the Gulf\n• **2005** · Roger Federer and Andre Agassi play tennis\n• **2013** · David Coulthard spins a Formula One car\n• **2021** · Łukasz Czepiela lands a plane', chips: [{ label: 'Show the Moments', go: 'moments' }] },
        { k: ['tennis', 'federer', 'agassi'], a: '**2005 · Tennis in the sky.** Roger Federer and Andre Agassi played a friendly tennis match on the helipad. The photographs travelled around the world.', chips: [{ label: 'Show the Moments', go: 'moments' }] },
        { k: ['golf', 'tiger', 'woods', 'tee'], a: '**2004 · A tee shot into the Gulf.** Before the Dubai Desert Classic, Tiger Woods stood on the helipad and drove golf balls out over the Gulf, more than 200 metres above the water.', chips: [{ label: 'Show the Moments', go: 'moments' }] },
        { k: ['formula', 'formula one', 'f1', 'car', 'coulthard', 'red bull', 'doughnuts'], a: '**2013 · Doughnuts at 210 m.** Former Formula One driver David Coulthard spun a Red Bull racing car in tight doughnuts on the pad, leaving tyre marks across the circle.', chips: [{ label: 'Show the Moments', go: 'moments' }] },
        { k: ['plane', 'aircraft', 'czepiela', 'pilot', 'landed', 'land'], a: '**2021 · A plane lands.** Polish pilot Łukasz Czepiela landed a specially adapted light aircraft on the roughly 27-metre helipad, the **first fixed-wing landing** there.', chips: [{ label: 'Show the Moments', go: 'moments' }, { label: 'CNN story ↗', href: 'https://amp.cnn.com/cnn/travel/article/czepiela-plane-landing-burj-al-arab-helipad' }] },
        { k: ['muntaha', 'al muntaha', 'restaurant top', 'cantilever', 'skyview', 'highest'], a: 'At the back, **200 metres** above the Gulf, the **Al Muntaha** restaurant reaches out from the mast. Its name means **"the highest"**. A **27-metre cantilever** carries it, with steel beams 1.6 m deep fanning out from the column.', chips: [{ label: 'Show Al Muntaha', go: 'skyview' }] }
      ],
      fallback: ['That\'s above my flight path 🚁', 'Nothing like that landed on the helipad, as far as this story knows.']
    },
    {
      id: 'lobby', short: 'Lobby', name: 'Lobby & atrium', icon: '✨', go: 'lobby',
      c: '#4F7DF3', c2: '#B5C8FF', cy: '#00E5FF', cy2: '#8FF5FF',
      guide: 'Guide · Lobby & atrium', job: 'walk you in: the entrance, the gold, the fountains and the 180 m atrium',
      sub: 'Gold, fountains, 180 m atrium',
      tagline: 'Gold leaf, fountains and a 180-metre atrium.',
      desc: 'Through the gold-framed doors: reception, the lounge, the gold columns, the aquariums, the stepped fountain and the atrium.',
      features: ['About 1,790 m² of 24-carat gold leaf', 'A star-shaped fountain jet up to 42 m', 'Atrium 180 m tall, one of the tallest hotel atriums', 'Aquariums framed in gold beside the escalators'],
      qa: [
        { k: ['gold', 'gold leaf', 'golden', '24 carat', 'carat', 'columns', 'column'], a: 'Spindle-shaped **columns finished in 24-carat gold leaf** rise around the lobby and atrium floor, linked by crescent arches. About **1,790 m² of gold leaf** is used across the hotel.', chips: [{ label: '✨ Show the gold columns', go: 'columns' }] },
        { k: ['atrium', 'tallest atrium', 'balconies', '180'], a: 'The atrium climbs **180 metres** between the two wings, one of the **tallest hotel atriums in the world**. White balconies with gold rails curve in scalloped waves, and their ceilings shift from deep blue to teal and green towards the top.', chips: [{ label: 'Show the atrium', go: 'atrium' }] },
        { k: ['fountain', 'fountains', 'water', 'jet', 'cascade', 'stepped'], a: 'Between the escalators, **black granite steps form a cascade**, with coloured glass glowing blue to red and jets leaping pool to pool. On the atrium floor above, a **star-shaped fountain** sends its jet up to **42 metres**. There\'s also a round mosaic fountain in the lobby.', chips: [{ label: 'Show the stepped fountain', go: 'fountain' }, { label: 'Lobby fountain', go: 'lobbyFountain' }] },
        { k: ['lobby', 'entrance', 'arrive', 'arriving', 'doors', 'reception', 'check in', 'lounge', 'sofa'], a: 'The private bridge brings guests to the entrance under a broad curved canopy. Inside, **gold and navy marble** underfoot, reception at a **gold desk** inside nested golden rings, and a long **curving red sofa** in the lounge.', chips: [{ label: 'Show the entrance', go: 'arrive' }, { label: 'Show reception', go: 'reception' }] },
        { k: ['lifts', 'elevator', 'elevators', 'lift doors'], a: 'The lift doors are patterned in **gold and black**, with fans and scrolls, set into walls of polished gold bands between cream marble pillars. The tower has **18 lifts** in all.', chips: [{ label: 'Show the lifts', go: 'lifts' }] },
        { k: ['aquariums', 'escalator', 'escalators'], a: 'Floor-to-ceiling **aquariums framed in gold** line the escalators up from the lobby. In this story they\'re shown as planted aquascapes with schools of tetras and rasboras (stylised).', chips: [{ label: 'Show the aquariums', go: 'aquariums' }] }
      ],
      fallback: ['I haven\'t polished that corner of the lobby yet ✨', 'That one isn\'t on my lobby tour.']
    },
    {
      id: 'mahara', short: 'Al Mahara', name: 'Al Mahara', icon: '🐠', go: 'mahara',
      c: '#22B8E6', c2: '#A3E6FA', cy: '#2CF5D8', cy2: '#A6FFF1',
      guide: 'Guide · Al Mahara', job: 'seat you beside the aquarium at the seafood restaurant',
      sub: '990,000 L aquarium',
      tagline: 'Dining beside a 990,000-litre aquarium.',
      desc: 'The hotel\'s seafood restaurant is built around a huge aquarium. In this story the tank is reimagined as a planted aquascape.',
      features: ['About 990,000 litres of seawater', 'Nearly 4,000 fish from 56 species in the hotel\'s aquariums', 'Red velvet chairs facing the tank', 'Story fish: rummy-nose, cardinal and ember tetras, harlequin rasboras'],
      qa: [
        { k: ['mahara', 'al mahara', 'seafood', 'restaurant', 'dining', 'dinner', 'eat'], a: '**Al Mahara** is the hotel\'s seafood restaurant, built around an aquarium of about **990,000 litres** of seawater. Diners sit on **red velvet chairs** facing the tank.', chips: [{ label: '🐠 Show Al Mahara', go: 'mahara' }] },
        { k: ['fish', 'species', 'how many fish', 'aquarium', 'tank', 'reef'], a: 'The hotel\'s aquariums are home to **nearly 4,000 fish from 56 species**. The real Al Mahara tank is a **seawater reef**; this story reimagines it as a planted aquascape (stylised, not the real tank).', chips: [{ label: 'A closer look at the tank', go: 'aquarium' }] },
        { k: ['tetra', 'tetras', 'rasbora', 'rasboras', 'cardinal', 'ember', 'rummy', 'harlequin'], a: 'Four kinds of fish swim in the story\'s tank:\n• **Rummy-nose tetra:** red head, black-and-white striped tail\n• **Cardinal tetra:** glowing blue stripe above a red belly\n• **Ember tetra:** small and bright orange all over\n• **Harlequin rasbora:** copper-pink with a black wedge near the tail', chips: [{ label: 'Show the fish', go: 'aquarium' }] },
        { k: ['real', 'accurate', 'stylised', 'stylized'], a: 'The tank here is a **stylised planted aquascape** made for this story. The real Al Mahara aquarium is a **seawater reef**, and the table layout and tank shape are approximate.' }
      ],
      fallback: ['That one swam right past me 🐠', 'Hmm, nothing about that in the tank.']
    },
    {
      id: 'royal', short: 'Royal Suite', name: 'Royal Suite', icon: '👑', go: 'suiteDoor',
      c: '#E5484D', c2: '#FFB4B6', cy: '#FF2FD6', cy2: '#FF9BEB',
      guide: 'Guide · Royal Suite', job: 'open the carved doors of the 780 m² Royal Suite',
      sub: '25th floor · 780 m² · 2 levels',
      tagline: 'Two levels, a private lift and a revolving bed.',
      desc: 'On the 25th floor: an entrance hall in red and gold silk, a majlis, a private cinema, dining for twelve and a revolving bed.',
      features: ['25th floor, 780 m² over two levels', 'Its own private lift and cinema', 'Round dining table for twelve', 'Revolving canopy bed and a red marble Jacuzzi'],
      qa: [
        { k: ['royal suite', 'royal', 'suite', 'biggest suite', 'largest', '780', 'floor 25'], a: 'On the **25th floor**, carved wooden doors in a gold frame open onto the **Royal Suite**: **780 m² over two levels**, with its **own private lift**.', chips: [{ label: '👑 Show the Royal Suite', go: 'suiteDoor' }] },
        { k: ['hall', 'staircase', 'chandelier', 'entrance hall'], a: 'The entrance hall is **red and gold silk** over polished wood, two storeys high under a golden ceiling and a crystal chandelier, with a **compass star** in the marble floor and a sweeping red-and-gold staircase.', chips: [{ label: 'Show the hall', go: 'royal' }] },
        { k: ['majlis', 'sitting room', 'cinema', 'tv', 'screen', 'movie'], a: 'The **majlis** is dressed like a tent: red silk gathered into the ceiling, striped sofas, gilded tables with black glass tops. The suite even has its **own private cinema**.', chips: [{ label: 'Show the majlis', go: 'suiteMajlis' }, { label: 'On the big screen', go: 'suiteTV' }] },
        { k: ['dining', 'table', 'twelve', '12', 'dining room'], a: 'Through wooden doors, a **round table set for twelve** stands under a painted dome and a crystal chandelier, on a carpet of red and gold.', chips: [{ label: 'Show the dining room', go: 'suiteDining' }] },
        { k: ['bed', 'bedroom', 'revolving', 'rotating', 'canopy'], a: 'Upstairs, a **four-poster bed** with black lacquered posts stands under a round red-and-gold canopy, and the **whole canopy bed revolves** slowly on its platform.', chips: [{ label: 'Show the revolving bed', go: 'suiteBedroom' }] },
        { k: ['bathroom', 'bath', 'jacuzzi', 'marble', 'tub'], a: 'The suite\'s bathrooms are lined with **marble**, each with a **full-size Jacuzzi**. Here a round tub of **red marble** sits inside a ring of gilded columns under a red-and-gold canopy.', chips: [{ label: 'Show the Jacuzzi', go: 'suiteBath' }] },
        { k: ['window', 'view', 'gulf view', 'sea view'], a: 'Beside the Jacuzzi, a wall of glass looks out over the sea from the **25th floor**, and the story steps out over the Gulf.', chips: [{ label: 'Show the view', go: 'suiteWindow' }] },
        { k: ['accurate', 'real', 'floor plan', 'layout'], a: 'Rooms, furniture and layout are an **interpretation after photographs**, not a floor plan.' }
      ],
      fallback: ['That room isn\'t behind these doors 👑', 'Hmm, the Royal Suite tour doesn\'t cover that.']
    },
    {
      id: 'project', short: 'This story', name: 'This 3D story', icon: '🧊', go: 'explore3d',
      c: '#34D399', c2: '#A7F3D0', cy: '#39FF88', cy2: '#B4FFD2',
      guide: 'Guide · This 3D story', job: 'explain how this 3D story works, and what you can do with it',
      sub: 'Modes, 3D, languages, sources',
      tagline: 'Built live in your browser from simple shapes.',
      desc: 'An independent 3D story built in your browser from simple shapes, with no scans and no 3D model file. Not affiliated with Jumeirah.',
      features: ['Classic and Cyber display modes', 'English and Arabic (right-to-left) editions', 'Narrated guided tour, free 3D explore, .glb download', 'Facts drawn from the references in the credits'],
      qa: [
        { k: ['how built', 'built', 'made', 'three', 'threejs', 'three.js', 'code', 'webgl', 'model', 'scan'], a: 'It\'s built **live in your browser from simple shapes**, with **no scans**. Proportions are taken from photographs and details are simplified. It uses three.js, Bootstrap and alfuix.', chips: [{ label: '🧊 Explore in 3D', act: 'explore' }] },
        { k: ['cyber', 'classic', 'mode', 'modes', 'neon', 'theme', 'dark'], a: 'There are two display modes: **Classic** (the default) and **Cyber**, a neon look with a HUD. The switch is top-left, and your choice is remembered in this browser.', chips: [{ label: '⚡ Switch to Cyber', act: 'cyber' }, { label: '🏛️ Back to Classic', act: 'classic' }] },
        { k: ['arabic', 'language', 'languages', 'translate', 'english', 'rtl'], a: 'The story comes in **English** and **Arabic** (right to left). The language switch is top-right.', chips: [{ label: 'عربي · Arabic edition', act: 'arabic' }] },
        { k: ['explore', '3d mode', 'orbit', 'zoom', 'free'], a: 'In **Explore in 3D** you can orbit around the hotel, zoom in on its parts, or step inside the atrium, Al Mahara and the Royal Suite. Drag to orbit, right-drag or two fingers to pan, scroll or pinch to zoom.', chips: [{ label: '🧊 Explore in 3D', act: 'explore' }] },
        { k: ['download', 'glb', 'model file', 'export'], a: 'Yes, you can **download the 3D model as a .glb file**. The button is at the end of the story and in Explore mode.', chips: [{ label: 'Go to the download', go: 'credits' }] },
        { k: ['tour', 'guided tour', 'narrated', 'narration', 'voice', 'audio'], a: 'The **guided tour** visits every chapter and reads it aloud with your browser\'s voice. Scrolling stops it.', chips: [{ label: '▶ Start the guided tour', act: 'tour' }] },
        { k: ['sources', 'references', 'facts', 'source', 'wikipedia', 'accurate'], a: 'Facts are drawn from the references in the credits: Wikipedia, Designing Buildings Wiki, Modern Steel Construction (AISC), Khaleej Times, Esquire Middle East and others. It\'s an **independent educational project**, so please check them before relying on them.', chips: [{ label: 'Show the references', go: 'credits' }, { label: 'Wikipedia ↗', href: 'https://en.wikipedia.org/wiki/Burj_Al_Arab' }] },
        { k: ['jumeirah', 'official', 'affiliated', 'owner', 'owned'], a: 'This story is **independent and not affiliated with Jumeirah**. For anything official about the hotel, please go to Jumeirah\'s own channels.' },
        { k: ['who made', 'maker', 'creator', 'author', 'designer of this', 'mohammad', 'azad'], a: 'Design by **Mohammad Azad**, also known as Abu Bilal Azad and Abu Ubaidullah Azad. You can even spot his site, mohammadazad.com, on the Royal Suite\'s big screen 😉', chips: [{ label: 'mohammadazad.com ↗', href: 'https://mohammadazad.com/' }, { label: 'See the big screen', go: 'suiteTV' }] },
        { k: ['award', 'awards', 'won', 'win', 'prize', 'recognition', 'recognised', 'css design awards', 'cssda', 'web guru', 'guru of the day', 'astonishing', 'site of the day', 'css winner', 'kudos'], a: 'This story has won **7 design awards**:\n• **CSS Design Awards:** Best UI Design, Best UX Design, Best Innovation and Special Kudos\n• **Web Guru Awards:** Guru of the Day\n• **Astonishing Awards:** Site of the Day\n• **CSS Winner:** CSSW Star', chips: [{ label: 'CSS Design Awards ↗', href: 'https://www.cssdesignawards.com/sites/inside-the-burj-al-arab/50746/' }, { label: 'Web Guru Awards ↗', href: 'https://www.webguruawards.com/sites/inside-the-burj-al-arab-interactive-3d-journey' }, { label: 'Astonishing Awards ↗', href: 'https://astonishingawards.com/nominee/inside-the-burj-al-arab/' }, { label: 'CSS Winner ↗', href: 'https://www.csswinner.com/details/inside-the-burj-al-arab/19574' }] }
      ],
      fallback: ['That\'s not in this story\'s settings 🧊', 'Hmm, I don\'t have that one.']
    }
  ];

  const C = {
    tour: { label: '▶ Guided tour', act: 'tour' },
    explore: { label: '🧊 Explore in 3D', act: 'explore' },
    guides: { label: '🧭 Pick a topic', act: 'guides' },
    fact: { label: '💡 Did you know?', ask: 'Tell me a fun fact' },
    maps: { label: '🗺️ Google Maps ↗', href: 'https://www.google.com/maps/search/?api=1&query=Burj+Al+Arab' }
  };

  const hello = () => { const h = new Date().getHours(); return h < 5 ? 'Up late? 🌙' : h < 12 ? 'Good morning ☀️' : h < 17 ? 'Good afternoon 👋' : 'Good evening 🌆'; };

  // ---------------------------------------------------------------- general intents (the Concierge)
  const INTENTS = [
    // small talk
    { id: 'greet', small: true, k: ['hi', 'hello', 'hey', 'hiya', 'yo', 'salam', 'salaam', 'assalamualaikum', 'assalamu alaikum', 'marhaba', 'ahlan', 'good morning', 'good afternoon', 'good evening', 'greetings', 'howdy'],
      r: () => [`${hello()} Welcome to the **Burj Al Arab**. I'm your Concierge. 🛎️`, 'Ask me anything about the hotel, or let me take you somewhere in the story.'],
      chips: [C.tour, { label: 'How tall is it?', ask: 'How tall is the Burj Al Arab?' }, { label: 'Is it really seven-star?', ask: 'Is it a seven-star hotel?' }, C.guides] },
    { id: 'howareyou', small: true, k: ['how are you', 'how r u', 'hows it going', 'how is it going', 'how do you do'],
      r: () => ['Splendid, thank you, and ready to show you around 🛎️ How can I help?'], chips: [C.tour, C.guides] },
    { id: 'thanks', small: true, fx: 'gold', k: ['thanks', 'thank you', 'thank u', 'thx', 'ty', 'cheers', 'shukran', 'appreciate', 'jazakallah'],
      r: () => ['My pleasure. 🛎️', 'Anything else I can arrange?'], chips: [C.fact, C.guides] },
    { id: 'bye', small: true, k: ['bye', 'goodbye', 'see you', 'see ya', 'good night', 'take care', 'later'],
      r: () => ['Thank you for visiting. Ma\'a salama! 👋', 'Before you go: the story ends at golden hour. Worth a look.'], chips: [{ label: '🌅 Golden hour', go: 'finale' }] },
    { id: 'positive', small: true, positive: true, fx: 'gold', k: ['love', 'amazing', 'awesome', 'beautiful', 'stunning', 'wow', 'great', 'cool', 'nice', 'incredible', 'gorgeous', 'impressive', 'brilliant', 'fantastic', 'love it', 'well done', 'mashallah', 'masha allah', 'perfect'],
      r: () => ['How kind! ✨ The hotel and I both thank you.', 'If you liked that, try the **Royal Suite**. The bed revolves.'], chips: [{ label: '👑 Royal Suite', mod: 'royal' }, C.explore] },
    { id: 'negative', fx: 'nodata', k: ['bad', 'boring', 'confusing', 'confused', 'hate', 'slow', 'laggy', 'lag', 'broken', 'not working', 'doesnt work', 'bug', 'stuck', 'crash'],
      r: () => ['I\'m sorry to hear that. 😕 The 3D story is heavy, so an older phone or browser can struggle.', 'A few things that help: close other tabs, try **Classic** mode, or read the story without the guided tour. Or ask me directly:'],
      chips: [{ label: '🏛️ Classic mode', act: 'classic' }, C.guides, C.fact] },
    { id: 'joke', small: true, fx: 'gold', k: ['joke', 'funny', 'make me laugh', 'lol', 'haha'],
      r: () => [[
        'Why did the hotel stand on an island? It wanted a little **sea-clusion**. 🏝️',
        'I asked for the seven-star room. They said all the stars were already **on the ceiling**. ✨',
        'The helipad\'s favourite sport? Tennis. It\'s used to people **serving from above**. 🎾',
        'Why is the atrium so tall? It **looked up to** everyone. 🏛️'
      ][Math.floor(Math.random() * 4)]], chips: [{ label: 'Another one 😄', ask: 'Tell me another joke' }, C.fact] },
    // honesty
    { id: 'bot', k: ['are you a bot', 'are you human', 'are you real', 'real person', 'are you ai', 'what are you', 'chatgpt', 'are you a robot', 'who are you', 'your name', 'talk to a human', 'real concierge'],
      r: () => ['I\'m **Burj AI**, a scripted Concierge. Every answer was written in advance from this story. There\'s no AI model behind me and nothing you type is stored or sent anywhere.', 'I\'m also **not** the hotel\'s real concierge: this is an independent project, not affiliated with Jumeirah.'],
      chips: [C.guides, { label: 'Who made this story?', ask: 'Who made this 3D story?' }] },
    { id: 'help', k: ['help', 'what can you do', 'what can i ask', 'options', 'menu', 'guide me'],
      r: () => ['I can answer questions about the Burj Al Arab and take you anywhere in the story. Or pick a topic:', '__guidecards'], chips: [C.tour, C.explore, C.fact] },
    // the hotel
    { id: 'what', k: ['what is burj al arab', 'what is the burj', 'burj al arab', 'about the hotel', 'tell me about the hotel', 'tell me about burj al arab', 'overview', 'the hotel', 'hotel'],
      r: () => ['The **Burj Al Arab** is a hotel shaped like a **billowing sail**, standing on its **own island** in the Arabian Gulf, off Dubai\'s Jumeirah Beach.', '• **321 m** tall, shaped like a dhow\'s sail\n• Opened **1 December 1999**\n• **202** duplex suites, up to the **780 m²** Royal Suite\n• A helipad **210 m** up'],
      chips: [C.tour, { label: '📐 Architecture', mod: 'design' }, C.guides] },
    { id: 'sevenstar', k: ['seven star', '7 star', 'seven-star', 'stars', 'star rating', 'five star', '5 star', 'rating'],
      r: () => ['Officially it\'s a **five-star deluxe** hotel. ⭐', 'The famous **"seven-star"** label is believed to come from a **British journalist\'s throwaway line**.'], chips: [{ label: '🌅 More surprising facts', go: 'finale' }, { label: 'Esquire: the seven-star myth ↗', href: 'https://www.esquireme.com/news/the-seven-star-myth' }] },
    { id: 'tallest', k: ['tallest', 'record', 'records', 'biggest', 'world record'],
      r: () => ['When it opened in **1999**, it was the **tallest hotel in the world**. It still claims to be the **tallest all-suite hotel**. Its atrium, at **180 m**, is one of the tallest hotel atriums in the world.'], chips: [{ label: '📐 How tall?', ask: 'How tall is it?' }] },
    { id: 'staff', k: ['staff', 'butler', 'butlers', 'service', 'employees', 'workers'],
      r: () => ['There are about **six staff for every guest** (6 : 1). 🛎️'], chips: [C.fact] },
    { id: 'pillow', k: ['pillow', 'pillows', 'pillow menu', 'sleep'],
      r: () => ['Guests choose from a **menu of 17 kinds of pillow**. 😴'], chips: [{ label: '👑 The revolving bed', ask: 'Tell me about the revolving bed' }] },
    { id: 'crystals', k: ['swarovski', 'crystals', 'crystal', 'junsui'],
      r: () => ['About **29,000 Swarovski crystals** cover the ceiling of the **Junsui** lounge. ✨'], chips: [C.fact] },
    { id: 'terrace', k: ['terrace', 'pool', 'pool deck', 'beach club', 'finland'],
      r: () => ['**The Terrace** pool deck, about **10,000 m²**, was built in **Finland in six pieces** and shipped about **2,800 miles** to Dubai.'], chips: [{ label: '🗺️ The Terrace on Maps ↗', href: 'https://www.google.com/maps/search/?api=1&query=Burj+Al+Arab+Terrace' }] },
    { id: 'restoration', k: ['restoration', 'renovation', 'closed', 'closing', 'refurbish', 'refurbishment', '2026'],
      r: () => ['In **April 2026**, Jumeirah announced a **restoration** of the hotel, expected to last **about 18 months**.', 'For dates and what\'s open, please check Jumeirah\'s own channels.'], chips: [{ label: 'Khaleej Times ↗', href: 'https://www.khaleejtimes.com/lifestyle/burj-al-arab-restoration-10-lesser-known-facts?amp=1' }] },
    { id: 'visit', k: ['visit', 'visiting', 'go there', 'get there', 'directions', 'map', 'maps', 'google maps', 'see it'],
      r: () => ['The hotel stands **280 m off Jumeirah Beach**, Dubai. You can see it, its island and the beach on Google Maps:'], chips: [C.maps, { label: '🏖️ Jumeirah Public Beach ↗', href: 'https://www.google.com/maps/search/?api=1&query=Jumeirah+Public+Beach+Dubai' }, { label: 'Visit Dubai ↗', href: 'https://www.visitdubai.com/en/stories/burj-al-arab' }] },
    { id: 'book', k: ['book', 'booking', 'reserve', 'reservation', 'price', 'prices', 'cost', 'how much', 'rate', 'rates', 'stay', 'night'],
      r: () => ['I\'m afraid I can\'t book rooms or quote prices 🛎️. This story is **independent** and not affiliated with Jumeirah.', 'For bookings and rates, please go to **Jumeirah\'s official website**. Note that a restoration was announced in April 2026, expected to last about 18 months.'], chips: [{ label: 'Visit Dubai ↗', href: 'https://www.visitdubai.com/en/stories/burj-al-arab' }] },
    { id: 'tour', k: ['tour', 'guided tour', 'start', 'start tour', 'narrated', 'show me around', 'take me'],
      r: () => ['The **guided tour** flies you through every chapter and reads each one aloud. Shall we?'], chips: [C.tour, C.explore] },
    { id: 'explore', k: ['explore', '3d', 'orbit', 'interactive', 'free roam', 'walk around'],
      r: () => ['In **Explore in 3D** you can orbit the hotel, zoom in on its parts, or step inside the atrium, Al Mahara and the Royal Suite.'], chips: [C.explore, { label: '🧊 About this story', mod: 'project' }] },
    { id: 'end', k: ['ending', 'finale', 'golden hour', 'last', 'end'],
      r: () => ['The story ends **back outside at golden hour**, as the sail catches the evening light, with a few things you might not know.'], chips: [{ label: '🌅 Go to the finale', go: 'finale' }] },
    // fun
    { id: 'fact', fact: true, k: ['fun fact', 'fact', 'facts', 'did you know', 'surprise me', 'something interesting', 'trivia', 'random'] }
  ];

  // ---------------------------------------------------------------- "Did you know?" cards (all from the story)
  const FACTS = [
    'Officially it\'s a **five-star deluxe** hotel. The "seven-star" label is believed to come from a British journalist\'s throwaway line.',
    'The **Terrace** pool deck was built in Finland in **six pieces** and shipped about **2,800 miles** to Dubai.',
    'There are about **six staff for every guest**.',
    'About **29,000 Swarovski crystals** cover the ceiling of the Junsui lounge.',
    'Guests choose from a menu of **17 kinds of pillow**.',
    'The tower stands on **230 concrete piles**, 40 m deep, held up only **by friction** in the sand.',
    'The steel trusses can **move up to 5 cm a day** in the desert heat.',
    'About **39%** of the tower\'s height has **no rooms at all**.',
    'About **1,790 m²** of **24-carat gold leaf** is used across the hotel.',
    'There are **no ordinary rooms**: all 202 units are duplex suites.',
    'The Royal Suite\'s **canopy bed revolves** slowly on its platform.',
    'In 2021 a pilot landed a **plane** on the roughly 27 m helipad, the first fixed-wing landing there.',
    'In this story, **every wall, fish and dolphin is built in code**: there is no 3D model file.',
    'This 3D story has won **7 design awards**, including **four from CSS Design Awards**.'
  ];

  const FALLBACKS = [
    ['Hmm, that one isn\'t on my concierge list yet 🛎️ I only know what\'s in this story.', 'Perhaps one of these?'],
    ['I\'m a scripted Concierge, so I may have missed what you meant. 🙏', 'Here\'s where I can take you:'],
    ['That\'s beyond my front desk. 🛎️', 'Try a topic, or one of these:']
  ];

  const INTRO_FIRST = [
    'Marhaba, and welcome to the **Burj Al Arab**! 🛎️ I\'m **Burj AI**, your Concierge.',
    'I can answer questions about the hotel, or take you anywhere in the story. The **narrated guided tour** is a lovely place to start, or step straight into **3D**.',
    'Or pick a **topic** below and I\'ll walk you through it.'
  ];
  const INTRO_BACK = ['Welcome back! 🛎️ Where shall we go this time?'];
  // the starter questions live in the suggestion slider above the input (no separate welcome block)
  const INTRO_CHIPS = [
    C.tour, C.explore,
    { label: '📏 How tall is it?', ask: 'How tall is the Burj Al Arab?' },
    { label: '⭐ Is it really seven-star?', ask: 'Is it a seven-star hotel?' },
    { label: '👑 The Royal Suite', mod: 'royal' },
    { label: '🚁 Helipad moments', ask: 'What famous moments happened on the helipad?' },
    { label: '🏝️ How does it stand on sand?', ask: 'How does it stand on sand?' },
    { label: '🏆 7 design awards', ask: 'What awards has this story won?' },
    C.guides, C.fact
  ];
  const NAV_CHIPS = [C.tour, C.explore, { label: '📐 Architecture', mod: 'design' }, { label: '👑 Royal Suite', mod: 'royal' }, C.guides, C.fact];
  const STOP = 'a an the is are am was were be been do does did i me my you your we our it its this that to of in on for with and or can could would should will what whats how why who when where which there here please tell about know want like just so if any some get got have has burj al arab hotel'.split(' ');

  // the three suggestions under each topic card: [label, question sent]
  const TOPIC_QS = {
    story: [['Why the UAE?', 'Tell me about the UAE'], ['Where is it in Dubai?', 'Where is it in Dubai?'], ['Jumeirah Beach?', 'Tell me about Jumeirah Beach']],
    design: [['Who designed it?', 'Who was the architect?'], ['How tall is it?', 'How tall is it?'], ['Why a sail shape?', 'Why the dhow sail shape?']],
    sky: [['What about the helipad?', 'Tell me about the helipad'], ['Famous helipad moments', 'What famous moments happened on the helipad?'], ['Tennis on the roof?', 'Tell me about the tennis match']],
    lobby: [['Is the gold real?', 'Is the gold leaf real?'], ['The 180 m atrium', 'Tell me about the atrium'], ['The dancing fountain', 'Tell me about the fountain']],
    mahara: [['What is Al Mahara?', 'What is Al Mahara?'], ['How many fish?', 'How many fish are there?'], ['Which fish are shown?', 'Tell me about the tetras']],
    royal: [['Inside the Royal Suite', 'Tell me about the Royal Suite'], ['The grand staircase', 'Tell me about the hall and staircase'], ['Majlis and cinema', 'Tell me about the majlis and cinema']],
    project: [['How was it built?', 'How was it built in code with three.js?'], ['Classic vs Cyber?', 'What are Classic and Cyber modes?'], ['Arabic edition?', 'Is there an Arabic version?'], ['🏆 Its awards', 'What awards has this story won?']],
  };
  return { TOPIC_QS, HOME, GUIDES, INTENTS, FACTS, FALLBACKS, INTRO_FIRST, INTRO_BACK, INTRO_CHIPS, NAV_CHIPS, STOP, C };
})();
