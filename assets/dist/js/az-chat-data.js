/*!
 * Azad AI: knowledge for the portfolio chat (az-chat.js).
 * Pre-written answers only. Every fact here comes from this site (about.html, the case study pages and llms.txt).
 * Rules: never invent clients, numbers or dates. If something isn't published, say so and point to email.
 * Links are relative to the site root; az-chat.js adds the right prefix for the page it runs on.
 *
 * © 2026 Mohammad Azad
 */
(function () {
  "use strict";

  var EMAIL = "iazad@outlook.com";
  var RESUME = "assets/img/Resume-Senior-Product-Designer-Mohammad-Azad.pdf";

  // ------------------------------------------------------------------ default persona theme (site primary)
  var HOME = { id: "home", name: "Everything", short: "All", icon: "bi-stars", c: "#59ffc0", c2: "#b6ffe4", cl: "#00a37a", cl2: "#00875f" };

  // ------------------------------------------------------------------ topics (like KogBee's modules)
  // c / c2 = dark theme colours, cl / cl2 = light theme colours (deeper, readable on a light page)
  var TOPICS = [
    {
      id: "career", short: "Career", name: "Career & experience", icon: "bi-briefcase",
      c: "#23a6d5", c2: "#8fd8f2", cl: "#0b7fab", cl2: "#06628a",
      sub: "13+ years · Delhi → Dubai",
      intro: "Let's talk about my career: 13+ years, from client websites in Delhi to RTA's command dashboards in Dubai.",
      desc: "From client websites and mobile apps in Delhi to a transport authority's command dashboards in Dubai.",
      features: ["Reach Employment Service · client RTA Dubai (Sep 2026 – now)", "CNS Dubai · client RTA Dubai (2023 – 2026)", "Skymet Weather · Team Lead, Product Design (2021 – 2023)", "Ams Softech · UI/UX Designer (2013 – 2021)"],
      link: { label: "Career on the About page", go: "about:#experience" },
      qa: [
        { k: ["now", "current", "currently", "present", "today", "reach", "reach employment"], a: "**Now (Sep 2026 – present):** Senior UI/UX Designer at **Reach Employment Service LLC**, with **RTA Dubai** as the client.\nSame client, new consultancy: I lead UI/UX for RTA's enterprise dashboards.\n• Evolving the design system (pattern library) across RTA platforms\n• Usability audits that turn complex requirements into clear product flows" },
        { k: ["cns", "cns dubai", "2023"], a: "**Jan 2023 – Aug 2026 · CNS Dubai** (client: RTA Dubai), Senior UI/UX Designer, Dubai.\n• Designed high-density monitoring and analysis dashboards with real-time data visualisation\n• Built RTA's scalable UI pattern library\n• Wrote front-end standards (HTML5, CSS3/SASS and JS specs) for developers" },
        { k: ["skymet", "team lead", "lead", "noida", "2021"], a: "**Aug 2021 – Jan 2023 · Skymet Weather Pvt. Ltd.**, Team Lead – Product Design, Noida.\n• Led design for SaaS weather-data analytics, from site maps to interactive wireframes\n• Used feedback and usage data to improve B2B dashboards\n• Ran design reviews and coached junior designers", chips: [{ label: "Skymet & Mahavedh case study", go: "portfolio/skymet-weather-forecast/" }] },
        { k: ["ams", "ams softech", "first job", "delhi", "2013", "started"], a: "**Dec 2013 – Aug 2021 · Ams Softech**, UI/UX Designer, Delhi.\n• Designed and built web and mobile apps in HTML5, CSS3, Bootstrap and Ionic for international clients\n• Aligned design with product and engineering goals\n• Recognised as a top-performing designer and mentored the team on modern UI" },
        { k: ["rta", "roads and transport", "transport authority"], a: "I've worked for **RTA Dubai** since January 2023: first through **CNS Dubai**, and from **September 2026** through **Reach Employment Service LLC**.\nThe work: high-density monitoring and analysis dashboards with real-time data, and RTA's scalable UI pattern library." },
        { k: ["mentor", "mentoring", "coach", "manage", "management", "team"], a: "Yes, I've led and coached designers:\n• **Skymet:** Team Lead for product design. I ran design reviews and coached junior designers\n• **Ams Softech:** mentored the team on modern UI\nI'm also a **Certified Scrum Master (PSM I)**, so I'm used to working inside agile teams." },
        { k: ["timeline", "history", "journey", "companies", "previous", "worked"], a: "__career" }
      ],
      fallback: ["That one isn't on my CV yet 📄", "Hmm, my career notes don't cover that."]
    },
    {
      id: "work", short: "Work", name: "Case studies", icon: "bi-columns-gap",
      c: "#ff9f43", c2: "#ffd0a1", cl: "#c76a10", cl2: "#a05408",
      sub: "Enterprise, SaaS & apps",
      intro: "Let's look at my work: enterprise dashboards, B2B SaaS, security systems and mobile apps.",
      desc: "Company and client projects: research, information architecture, design systems and screens, often front-end too.",
      features: ["Security & government: assessments, risk, case management, visitor monitoring", "Command centres: iMonitor for a city's transport assets", "SaaS & data: Skymet & Mahavedh, Projects, Tickly", "Mobile apps: Livery, Jaye, Food on Wheel, beDigital, attendance"],
      link: { label: "Open the Work tab", go: "tab:my-work" },
      qa: [
        { k: ["best", "favourite", "favorite", "proudest", "top", "highlight", "start with"], a: "If you only open one, start with the **Security Maturity Assessment**: an Arabic-first enterprise web app for 100+ government departments. I led the UX/UI: research, information architecture, a 9-step approval workflow and 49 screens in Figma.\nFor something bigger and more visual, **iMonitor** is a city transport command centre on a live 3D map." },
        { k: ["dashboard", "dashboards", "command", "monitoring", "control"], a: "Dashboards are my speciality. A few to open:\n• **iMonitor:** buses, taxis, metro and boats on a live 3D map, with alerts and dispatch\n• **Security Risk:** attacks by country, type and source, every risk scored and tracked to closed\n• **Visitor Monitoring:** a live heatmap and one threat level for a sensitive site\n• **Skymet & Mahavedh:** data from 20,000+ automatic weather stations" },
        { k: ["security", "government", "risk", "assessment", "case management", "investigation"], a: "Security and government work on this site:\n• **Security Maturity Assessment:** 100+ departments, ~115 users in 8 roles, weighted scoring across IT, OT, Fraud & Corruption and Physical\n• **Security Risk:** the command view of an organisation's digital security\n• **Case Management System:** reports of abuse, theft, bribery and misconduct, in Arabic\n• **iTracker** and **Visitor Monitoring:** facility access and site security" },
        { k: ["mobile", "app", "apps", "android", "ios", "phone"], a: "Mobile apps I designed:\n• **Livery:** parcel delivery riders, several orders on one route\n• **Jaye:** home cooks and neighbours, in three apps\n• **Food on Wheel:** food trucks and karts on a map\n• **beDigital:** digital business cards by QR code\n• **Attendance Management:** 17 screens, each in dark and light\n• **Mahavedh:** a professional network for India's farmers\nAnd my own: **Vault Zero**, **Mizan** and **Alif**." },
        { k: ["ecommerce", "e-commerce", "store", "shop", "shopping", "furniture"], a: "**Indija** is a B2C furniture store for India, built on research with 15 shoppers: rooms and collections, product pages that answer every question, a short checkout and order tracking. UX research, UI design and front-end by me.\nThere's also **Butterfly**, a cosmetics e-commerce template with eight home pages." },
        { k: ["ai", "chat", "document", "documents", "pdf"], a: "**AI Document Chat** is a chat interface for talking to documents: upload a PDF, ask in plain language and get context-aware answers with citations, in light and dark themes. UX and UI by me." },
        { k: ["how many", "count", "number of projects", "projects"], a: "I've worked on **300+ projects** over 13+ years. The site shows a curated set: 20 company case studies, 4 of my own products, 3 templates and 2 Labs experiments." }
      ],
      fallback: ["That project isn't in my case studies yet 🗂️", "I don't have a case study for that one."]
    },
    {
      id: "products", short: "Products", name: "My products", icon: "bi-box",
      c: "#d4b872", c2: "#efdcaa", cl: "#977620", cl2: "#7a5f12",
      sub: "Vault Zero · Mizan · Alif · Alfuix",
      intro: "Let's talk about the things I built and shipped myself.",
      desc: "Products I designed, built and published, mostly solo, some with AI (Antigravity) as a pair-programmer.",
      features: ["Vault Zero: 100% offline password manager (Android)", "Mizan: offline personal accountant with a Zakat manager", "Alif: ad-free Islamic app, 100K+ downloads, rated 5.0", "Alfuix: open-source CSS toolkit for futuristic UI"],
      link: { label: "Open the Products tab", go: "tab:products" },
      qa: [
        { k: ["vault", "vault zero", "password", "password manager", "passwords"], a: "**Vault Zero** is a free, 100% offline password manager for Android.\n• AES-256-GCM encryption, PBKDF2 key stretching (100,000 rounds)\n• Offline autofill behind a biometric gate\n• Encrypted .vault backups\n• 8 languages with right-to-left support\nNo account and no cloud database. I designed, engineered and published it on Google Play on my own, with AI (Antigravity) as a development partner.", chips: [{ label: "Open Vault Zero", go: "product/vault-zero/" }, { label: "Google Play ↗", go: "https://play.google.com/store/apps/details?id=io.vaultzero.app" }] },
        { k: ["mizan", "accountant", "budget", "zakat", "finance", "money", "expense"], a: "**Mizan** (ميزان, \"balance\") is a free, 100% offline personal accountant for Android 8.0+.\n• Multi-wallet cash ledger and monthly budget burn rate\n• A Zakat manager that keeps each gold and silver wealth on its own lunar Hawl\n• Expense Guard: ghost subscriptions and impulse cooling-off timers\n• Saving goals (Gullak), wedding and project budgets, a printable emergency paper key\nNo account, no ads, 8 languages. I built it solo with Ionic, React and Capacitor, with Antigravity as pair-programmer.", chips: [{ label: "Open Mizan", go: "product/mizan/" }] },
        { k: ["alif", "islamic", "quran", "prayer", "muslim", "dawah"], a: "**Alif** is a free, 100% ad-free Islamic app for Android: prayer times, the Quran with audio, Qibla, mood-based Duas, Tasbih, a Hajj & Umrah guide, a Hijri calendar and a Ramadan quiz.\n**100K+ downloads, rated 5.0** on Google Play. It's by Alif Islamic Dawah, a small team I lead as the designer. There's also the Alif website.", chips: [{ label: "Open Alif", go: "product/alif/" }, { label: "Alif website (case study)", go: "product/alif-islamic-dawah/" }] },
        { k: ["alfuix", "css framework", "framework", "toolkit", "clip path", "clip-path", "fui", "open source"], a: "**Alfuix** is my open-source (MIT) CSS and SCSS toolkit for futuristic, sci-fi interfaces.\n• Every shape is one 24-point clip-path polygon moved by CSS variables\n• Borders and inner plates that follow the cut, hexagons, 49 background patterns\n• RTL-aware, extends Bootstrap or Tailwind, no JavaScript\nThis whole site, and this chat window, are built with it. It's on npm and GitHub.", chips: [{ label: "Open Alfuix", go: "product/alfuix/" }, { label: "alfuix.com ↗", go: "https://www.alfuix.com/" }] },
        { k: ["templates", "template", "theme", "themes", "gumroad", "templatemonster", "buy", "download"], a: "__templates" },
        { k: ["ai", "antigravity", "solo", "alone", "yourself", "built"], a: "I build my products end to end, design, code and release. **Vault Zero** and **Mizan** were built solo with Google DeepMind's **Antigravity** as an AI pair-programmer. AI speeds up the build; the product decisions stay mine." }
      ],
      fallback: ["That one isn't on my shelf of products yet 📦", "I haven't shipped anything like that (yet)."]
    },
    {
      id: "labs", short: "Labs", name: "Labs & awards", icon: "bi-trophy",
      c: "#a78bfa", c2: "#d5c8fd", cl: "#6d4fd6", cl2: "#5536b8",
      sub: "3D, games & 18+ awards",
      intro: "Welcome to the Labs: my personal experiments, and the awards they won.",
      desc: "Personal showcases built in code, not products, plus the recognition the site and experiments received.",
      features: ["Inside the Burj Al Arab: scroll-driven 3D story in three.js", "Ocean Run: underwater racing game in the browser", "18+ design awards (CSS Design Awards, Web Guru, Astonishing, CSS Winner)"],
      link: { label: "Open the Labs tab", go: "tab:labs" },
      qa: [
        { k: ["burj", "burj al arab", "3d", "three", "threejs", "three.js", "hotel"], a: "**Inside the Burj Al Arab** is a scroll-driven 3D story: one camera flies through **43 stops**, from a turning globe to a helicopter landing on the helipad.\nThe hotel, interiors, coast and wildlife are built in code with three.js, **with no 3D model file**. Classic and Cyber modes, English and Arabic (RTL) editions, a narrated tour.\nIt's a personal showcase, not affiliated with Jumeirah.", chips: [{ label: "Open the case study", go: "labs/burj-al-arab/" }] },
        { k: ["ocean", "ocean run", "game", "games", "racing", "fish", "play"], a: "**Ocean Run** is an underwater racing game in the browser, free to play.\n• 15 fish, each with its own ability, and 8 tracks\n• Run & Escape (a Mega Shark chases you), Grand Race against AI rivals, and two-player split screen\n• Classic and neon Cyber looks; ocean sounds synthesised with Web Audio, no sound files\nBuilt with three.js, GLSL, Bootstrap, Alfuix and Sass.", chips: [{ label: "Play Ocean Run", go: "labs/ocean-run/play/" }, { label: "Case study", go: "labs/ocean-run/" }] },
        { k: ["award", "awards", "won", "win", "recognition", "prize", "css design awards", "cssda"], a: "__awards" },
        { k: ["web guru", "guru of the day"], a: "The site has won **Guru of the Day** at the Web Guru Awards for the portfolio, the Burj Al Arab story, Ocean Run and KogBee — plus **Guru of the Month** for the Burj Al Arab story." }
      ],
      fallback: ["That experiment is still on the whiteboard 🧪", "Nothing like that in the Labs yet."]
    },
    {
      id: "skills", short: "Skills", name: "Skills & tools", icon: "bi-tools",
      c: "#f472b6", c2: "#fbbfdc", cl: "#c02d7c", cl2: "#9c1c62",
      sub: "Design, AI & front-end",
      intro: "Let's talk skills: design, AI tools and the code that ships the design.",
      desc: "Design tools, AI tools and front-end engineering, plus the methods I use to keep big products consistent.",
      features: ["Design: Figma, Adobe XD, Photoshop, Illustrator", "AI: Antigravity, Claude Code & Design, Gemini, Figma AI", "Front-end: HTML5, CSS3/SASS, JavaScript, React, Angular, Ionic", "Method: Agile/Scrum (PSM I), Design Thinking, Atomic Design"],
      link: { label: "Skills on the About page", go: "about:#skills" },
      qa: [
        { k: ["figma", "xd", "adobe", "photoshop", "illustrator", "design tools", "design tool"], a: "**Design tools:** Figma (and FigJam), Adobe XD, Photoshop, Illustrator and PowerPoint.\nFigma is my main tool; the Security Maturity Assessment, for example, was 49 screens in Figma." },
        { k: ["code", "coding", "developer", "frontend", "front-end", "html", "css", "javascript", "react", "angular", "ionic", "tailwind", "bootstrap", "jquery"], a: "Yes, I code. **Front-end:** HTML5, CSS3/SASS, JavaScript, jQuery, React JS, Angular, Tailwind CSS, Bootstrap, Ionic and my own Alfuix.\nI often build the UI myself (Mahavedh in Ionic, Indija, beDigital, Jaye, the Assets Management System) and I write front-end specs for developers. I'm also in the **Top 100 CSS developers** on CSSBattle." },
        { k: ["ai", "claude", "gemini", "antigravity", "figma ai", "chatgpt", "ai tools"], a: "__ai" },
        { k: ["design system", "design systems", "pattern library", "components", "atomic"], a: "I build **systems, not just screens**: reusable components, patterns and documentation that keep big products consistent.\n• Built RTA's scalable UI pattern library, and now evolve it across RTA platforms\n• Design systems in my case studies (e.g. the Security Maturity Assessment)\n• **Alfuix**, my own open-source UI toolkit" },
        { k: ["research", "ux research", "testing", "usability", "interview", "interviews"], a: "UX research is where my work starts: **understand before designing**. I do user research, requirement analysis, stakeholder management and usability audits.\nExample: **Indija** was built on research with 15 shoppers." },
        { k: ["salesforce", "wordpress", "woocommerce", "crm", "cms"], a: "**Systems & CRM:** Salesforce Lightning Design System, WordPress and WooCommerce. I also design CRM and ERP dashboards." },
        { k: ["azure", "seo", "cpanel", "hosting", "server"], a: "**Infrastructure & SEO:** Azure, SEO, and cPanel / Plex / Direct Panel for hosting." },
        { k: ["scrum", "agile", "psm", "method", "methodology", "design thinking"], a: "**Methodology:** Agile / Scrum (I'm a **Professional Scrum Master I**, PSM I, from Scrum.org), Design Thinking, Atomic Design and User Research." }
      ],
      fallback: ["That's not in my toolbox, as far as this site says 🧰", "Hmm, I don't have that skill listed."]
    },
    {
      id: "hire", short: "Hire", name: "Work with me", icon: "bi-person-check",
      c: "#59ffc0", c2: "#b6ffe4", cl: "#00a37a", cl2: "#00875f",
      sub: "Roles, contact & résumé",
      intro: "Thinking of working together? Here's how.",
      desc: "Open to senior product and UI/UX design roles, and to working with teams on complex products.",
      features: ["Hiring: Senior Product / UI/UX Designer", "Working together: dashboards, SaaS, design systems, AI-built products", "Email: " + EMAIL, "Résumé (PDF) and LinkedIn"],
      link: { label: "Contact on the About page", go: "about:#contact" },
      qa: [
        { k: ["role", "roles", "position", "positions", "open to", "looking for", "job", "jobs"], a: "I'm open to:\n• UI Design and UX Design\n• Product Design\n• UI Development, Product Development and UI Engineer roles\nMost of all **senior product and UI/UX design roles**: leading design for data-heavy SaaS and enterprise platforms, from research and design systems to dashboards and front-end." },
        { k: ["freelance", "project", "contract", "collaborate", "together", "client", "hire"], a: "For working together I take on **complex products, made clear**: dashboards, SaaS platforms, design systems and AI-built products, from discovery to handoff.\nThe best way to start is an email with a few lines about the product and the timeline." },
        { k: ["salary", "rate", "rates", "price", "pricing", "cost", "charge", "fee", "budget"], a: "I don't publish rates or salary expectations on the site. They depend on the role or the scope, so please email me at **" + EMAIL + "** and we can talk." },
        { k: ["relocate", "relocation", "remote", "onsite", "visa", "country", "abroad"], a: "I'm based in **Dubai, UAE**. The site doesn't cover remote work or relocation, so please ask me directly at **" + EMAIL + "**." },
        { k: ["notice", "start date", "when can you start", "availability", "available"], a: "My notice period and start date aren't on the site. Email me at **" + EMAIL + "** and I'll reply with the details." }
      ],
      fallback: ["Good question for a real conversation ✉️", "That's one to ask me directly."]
    }
  ];

  // ------------------------------------------------------------------ chips used in several places
  var C = {
    email: { label: "✉️ Email me", act: "email" },
    resume: { label: "📄 Résumé (PDF)", act: "resume" },
    linkedin: { label: "LinkedIn ↗", go: "https://www.linkedin.com/in/mohammad-azad" },
    topics: { label: "🧭 Pick a topic", act: "topics" },
    work: { label: "🗂️ See my work", go: "tab:my-work" },
    about: { label: "👤 About page", go: "about.html" },
    note: { label: "💡 Surprise me", ask: "Tell me a fun fact" }
  };

  // ------------------------------------------------------------------ general intents
  function hello() {
    var h = new Date().getHours();
    return h < 5 ? "Up late? 🌙" : h < 12 ? "Good morning! ☀️" : h < 17 ? "Good afternoon! 👋" : "Good evening! 🌆";
  }

  var INTENTS = [
    // ---- small talk
    { id: "greet", small: true, k: ["hi", "hello", "hey", "hiya", "heya", "yo", "hola", "namaste", "salam", "salaam", "assalamualaikum", "assalamu alaikum", "marhaba", "good morning", "good afternoon", "good evening", "sup", "whats up", "howdy", "greetings"],
      r: function () { return [hello() + " I'm **Azad AI**, Mohammad's digital twin.", "Ask me about my work, products, career or how to hire me."]; },
      chips: [{ label: "Who are you?", ask: "Who is Mohammad Azad?" }, { label: "What do you specialise in?", ask: "What do you specialise in?" }, C.work, C.topics] },
    { id: "salam", small: true, k: ["walaikum salam", "wa alaikum", "waalaikumsalam", "walaikumsalam"],
      r: function () { return ["Wa alaikum assalam! 🌙 How can I help?"]; }, chips: [C.topics] },
    { id: "howareyou", small: true, k: ["how are you", "how r u", "how are u", "hows it going", "how is it going", "how do you do", "you ok", "how have you been"],
      r: function () { return ["Doing great, thanks, and always ready to talk design 😄 How about you?"]; },
      chips: [{ label: "I'm good!", ask: "I'm good" }, { label: "Show me your work", ask: "Show me your best work" }] },
    { id: "imgood", small: true, k: ["im good", "i am good", "im fine", "i am fine", "doing well", "im great", "not bad", "all good"],
      r: function () { return ["Glad to hear it! 🙌 What would you like to know?"]; }, chips: [C.topics, C.work] },
    { id: "thanks", small: true, fx: "spark", k: ["thanks", "thank you", "thank u", "thx", "ty", "cheers", "appreciate", "appreciated", "shukriya", "shukran", "jazakallah", "dhanyavad"],
      r: function () { return ["You're welcome! 😊", "Anything else? I'm happy to keep going."]; }, chips: [C.topics, C.email] },
    { id: "bye", small: true, k: ["bye", "goodbye", "see you", "see ya", "later", "cya", "good night", "take care", "gotta go"],
      r: function () { return ["Thanks for stopping by! 👋 If you'd like to talk for real, I'm at **" + EMAIL + "**."]; }, chips: [C.email, C.linkedin] },
    { id: "positive", small: true, positive: true, fx: "spark", k: ["love", "awesome", "amazing", "great", "cool", "nice", "wow", "beautiful", "fantastic", "brilliant", "impressive", "perfect", "superb", "love it", "well done", "good job", "fire", "dope", "neat", "incredible", "excellent", "stunning", "masha allah", "mashallah"],
      r: function () { return ["That means a lot, thank you! ✨", "If you liked this, the **Burj Al Arab** 3D story won 8 awards. Worth a look."]; },
      chips: [{ label: "🏆 Awards", ask: "What awards have you won?" }, { label: "Inside the Burj Al Arab", go: "labs/burj-al-arab/" }, C.email] },
    { id: "negative", fx: "nodata", k: ["bad", "hate", "sucks", "terrible", "awful", "useless", "boring", "confusing", "confused", "not working", "broken", "bug", "annoying", "worst", "stupid", "dont like"],
      r: function () { return ["Sorry about that 😕 I'm a scripted helper, so I don't always get it right.", "If something on the site isn't working, I'd really like to know: **" + EMAIL + "**. Or try one of these:"]; },
      chips: [C.email, C.topics, C.work] },
    { id: "joke", small: true, fx: "spark", k: ["joke", "funny", "make me laugh", "lol", "haha", "lmao"],
      r: function () {
        var j = [
          "Why did the designer break up with the grid? 💔 They needed more **space**.",
          "My dashboards have 40 widgets. My fridge has 2 items. Priorities. 📊",
          "A user, a developer and a designer walk into a bar. The designer moves the bar 2px to the left. 😄",
          "I asked for feedback on my dark theme. Nobody could see it. 🌚",
          "\"Can you make the logo bigger?\" is my horror story. 👻"
        ];
        return [j[Math.floor(Math.random() * j.length)]];
      }, chips: [{ label: "Another one 😄", ask: "Tell me another joke" }, C.note] },
    // ---- honesty
    { id: "bot", k: ["are you a bot", "are you human", "are you real", "real person", "are you ai", "what are you", "your name", "are you chatgpt", "chatgpt", "are you a robot", "talk to human", "talk to a human", "real human", "speak to someone", "is this really you", "is this mohammad"],
      r: function () { return ["I'm **Azad AI**, a scripted digital twin. Every answer was written in advance from this website. There's no AI model behind me and nothing you type is stored or sent anywhere.", "To talk to the real Mohammad, email **" + EMAIL + "** or message him on LinkedIn."]; },
      chips: [C.email, C.linkedin, C.topics] },
    { id: "help", k: ["help", "what can you do", "what can i ask", "options", "menu", "commands", "guide me", "assist"],
      r: function () { return ["I can answer questions about:", "• **Career:** where I've worked, RTA, Skymet\n• **Work:** case studies and dashboards\n• **Products:** Vault Zero, Mizan, Alif, Alfuix\n• **Labs & awards:** Burj Al Arab, Ocean Run\n• **Skills:** tools, AI and code\n• **Hiring:** roles, contact and résumé", "Pick a topic and I'll answer from that angle first:", "__topiccards"]; } },

    // ---- who / what
    { id: "who", k: ["who are you", "who is mohammad", "who is mohammad azad", "about you", "tell me about yourself", "introduce yourself", "introduce", "who is this", "your story", "about mohammad", "mohammad", "azad", "yourself"],
      r: function () { return ["I'm **Mohammad Azad**, a Senior UX Designer based in **Dubai, UAE**, with **13+ years** in UI/UX. (Well, his digital twin 🤖)", "I specialise in strategic, operational, analytical and security dashboards for complex platforms (ERP, CRM, B2B and eCommerce), turning data-heavy systems into clear, scalable experiences.", "Today I'm Senior UI/UX Designer for **RTA Dubai**, and founder of **alfuix.com**."]; },
      chips: [{ label: "Where do you work?", ask: "Where do you work now?" }, { label: "Your philosophy", ask: "What is your design philosophy?" }, C.work, C.resume] },
    { id: "fullname", k: ["full name", "real name", "abu ubaidullah", "complete name"],
      r: function () { return ["My full name is **Abu Ubaidullah Azad Mohammad Azad**. Most people just call me Mohammad, or Azad. 🙂"]; } },
    { id: "specialty", k: ["what do you do", "what you do", "specialise", "specialize", "speciality", "specialty", "expertise", "expert", "services", "focus", "dashboards", "dashboard", "ux designer", "ui designer", "product designer"],
      r: function () { return ["I design **complex, data-heavy products for people who use them all day**.", "• Strategic, operational, analytical and security dashboards\n• Enterprise platforms, workflow systems and design systems\n• ERP, CRM, B2B SaaS and eCommerce\n• AI product experiences, and front-end to ship them", "I work end to end: research and UX, UI, front-end engineering and release."]; },
      chips: [{ label: "Dashboard projects", ask: "Show me your dashboard projects" }, { label: "Do you code?", ask: "Do you code?" }, C.work] },
    { id: "now", k: ["where do you work", "current job", "current company", "current role", "employer", "company", "rta", "rta dubai", "job now", "work now", "currently"],
      r: function () { return ["Since **September 2026** I've been Senior UI/UX Designer at **Reach Employment Service LLC**, with **RTA Dubai** (Roads and Transport Authority) as the client.", "I lead UI/UX for RTA's enterprise dashboards and evolve the design system across RTA platforms. Before that I worked for RTA through **CNS Dubai** (2023 – 2026)."]; },
      chips: [{ label: "Full career", ask: "Tell me about your career" }, { label: "💼 Career topic", topic: "career" }] },
    { id: "years", k: ["how many years", "years of experience", "experience", "how long", "how experienced", "senior"],
      r: function () { return ["**13+ years in UI/UX**, since December 2013, with **300+ projects** worked and **18+ design awards**."]; },
      chips: [{ label: "Career journey", ask: "Tell me about your career" }, { label: "🏆 Awards", ask: "What awards have you won?" }] },
    { id: "numbers", k: ["numbers", "stats", "statistics", "how many projects", "projects worked", "by the numbers"],
      r: function () { return ["By the numbers:", "• **13+** years in UI/UX\n• **300+** projects worked\n• **18+** design awards"]; } },
    { id: "location", k: ["where are you", "where are you based", "based", "location", "live", "city", "dubai", "uae", "from", "india", "where do you live"],
      r: function () { return ["I'm based in **Dubai, UAE** 🇦🇪. My career started in **Delhi, India** (Ams Softech), then Noida (Skymet), and I moved to Dubai in 2023."]; },
      chips: [{ label: "Can you relocate?", ask: "Can you relocate?" }, { label: "Career journey", ask: "Tell me about your career" }] },
    { id: "career", k: ["career", "journey", "history", "background", "previous jobs", "past jobs", "companies", "work history", "timeline", "cv"],
      r: function () { return ["__career"]; }, chips: [{ label: "💼 Career topic", topic: "career" }, C.resume] },
    { id: "philosophy", k: ["philosophy", "approach", "process", "how do you work", "how you work", "principles", "design for decisions", "work for money", "values", "mindset"],
      r: function () { return ["My motto: **\"Work for money. Design for decisions.\"**", "• **Think clearly:** understand before designing. Simplify complex information so people decide with confidence\n• **Design consistently:** build systems, not just screens\n• **Build confidently:** combine design, front-end engineering and AI workflows to ship production-ready products", "Good design should feel simple, clear, consistent and purposeful, especially when it matters most."]; },
      chips: [{ label: "Design systems", ask: "Do you build design systems?" }, { label: "AI workflow", ask: "How do you use AI?" }] },
    { id: "ai", k: ["ai", "artificial intelligence", "claude", "gemini", "antigravity", "figma ai", "ai workflow", "use ai", "ai native", "ai-native", "vibe coding", "llm"],
      r: function () { return ["__ai"]; }, chips: [{ label: "Vault Zero (built with AI)", ask: "Tell me about Vault Zero" }, { label: "AI Document Chat", ask: "AI document chat project" }] },
    { id: "code", k: ["do you code", "can you code", "developer", "front end", "frontend", "front-end", "programming", "html", "css", "javascript", "react", "angular", "engineer"],
      r: function () { return ["Yes! I design **and** build. Front-end: HTML5, CSS3/SASS, JavaScript, React, Angular, Ionic, Tailwind and Bootstrap.", "I'm in the **Top 100 CSS developers** on CSSBattle, and I made **Alfuix**, the CSS toolkit this site runs on."]; },
      chips: [{ label: "Alfuix", ask: "What is Alfuix?" }, { label: "🧰 Skills topic", topic: "skills" }] },
    { id: "skills", k: ["skills", "tools", "tech stack", "stack", "software", "what do you use", "figma", "adobe xd"],
      r: function () { return ["My toolbox:", "• **Design:** Figma, Adobe XD, Photoshop, Illustrator, PowerPoint\n• **AI:** Antigravity, Claude Code & Design, Gemini, Figma AI\n• **Front-end:** HTML5, CSS3/SASS, JavaScript, jQuery, React, Angular, Tailwind, Bootstrap, Alfuix, Ionic\n• **Systems:** Salesforce Lightning Design System, WordPress, WooCommerce\n• **Method:** Agile/Scrum (PSM I), Design Thinking, Atomic Design, User Research"]; },
      chips: [{ label: "🧰 Skills topic", topic: "skills" }, { label: "Skills on the About page", go: "about:#skills" }] },
    { id: "designsystem", k: ["design system", "design systems", "pattern library", "component library", "components", "ui kit"],
      r: function () { return ["Yes. I build **systems, not just screens**. I built RTA's scalable UI pattern library and keep evolving it across RTA platforms, and I made **Alfuix**, an open-source UI toolkit.", "Reusable components and patterns keep big products consistent and let teams move faster."]; } },
    { id: "rtl", k: ["arabic", "rtl", "right to left", "bilingual", "multilingual", "languages", "localisation", "localization"],
      r: function () { return ["Right-to-left and multilingual design is a big part of my work:", "• **Security Maturity Assessment:** Arabic-first, with English\n• **Case Management System:** in Arabic\n• **Vault Zero** and **Mizan:** 8 languages, RTL for Arabic and Urdu\n• **Inside the Burj Al Arab:** an Arabic RTL edition\n• **Alfuix** is RTL-aware"]; } },
    { id: "industries", k: ["industries", "industry", "domains", "domain", "sectors", "erp", "crm", "b2b", "saas", "enterprise", "government"],
      r: function () { return ["I've designed for government and transport (RTA Dubai), security, weather data (Skymet), agriculture (Mahavedh), HR and recruitment, facility access, e-commerce, food delivery and logistics.", "The common thread: **ERP, CRM, B2B SaaS and enterprise platforms** with lots of data."]; }, chips: [C.work] },

    // ---- work & products
    { id: "work", k: ["portfolio", "case studies", "case study", "your work", "projects", "show me your work", "best work", "examples", "samples"],
      r: function () { return ["My work in four groups:", "__topiccards:work,products,labs", "Or start with the **Security Maturity Assessment**, my deepest enterprise case study."]; },
      chips: [{ label: "Security Maturity Assessment", go: "portfolio/security-assessment-management/" }, { label: "iMonitor", go: "portfolio/iMonitor/" }, { label: "🗂️ Work tab", go: "tab:my-work" }] },
    { id: "products", k: ["products", "your products", "apps you built", "own products", "side projects", "built yourself", "shipped"],
      r: function () { return ["Products I built and shipped myself:", "• **Vault Zero:** 100% offline password manager\n• **Mizan:** offline personal accountant with a Zakat manager\n• **Alif:** ad-free Islamic app, 100K+ downloads, rated 5.0\n• **Alfuix:** open-source CSS toolkit for futuristic UI"]; },
      chips: [{ label: "📦 Products topic", topic: "products" }, { label: "Products tab", go: "tab:products" }] },
    { id: "templates", k: ["templates", "template", "html template", "themes", "theme", "gumroad", "templatemonster", "buy", "aconic", "butterfly", "travel engine", "figma kit", "ui kit"],
      r: function () { return ["__templates"]; }, chips: [{ label: "Templates tab", go: "tab:templates" }, { label: "Gumroad store ↗", go: "https://iazad.gumroad.com/" }] },
    { id: "labs", k: ["labs", "experiments", "experiment", "personal projects", "fun projects", "creative"],
      r: function () { return ["Labs are my personal experiments:", "• **Inside the Burj Al Arab:** a scroll-driven 3D story, built in code with three.js\n• **Ocean Run:** an underwater racing game you can play in the browser"]; },
      chips: [{ label: "🏆 Labs topic", topic: "labs" }, { label: "Play Ocean Run", go: "labs/ocean-run/play/" }] },
    { id: "awards", k: ["awards", "award", "won", "recognition", "prizes", "css design awards", "cssda", "site of the day", "guru of the day"],
      r: function () { return ["__awards"]; }, chips: [{ label: "Awards tab", go: "tab:awards" }, { label: "Awards on the About page", go: "about:#awards" }] },
    { id: "site", k: ["this site", "this website", "built this site", "how is this site built", "website built", "site built", "this chat", "this chatbot", "how does this chat work"],
      r: function () { return ["This site is hand-built with **Bootstrap**, my own **Alfuix** toolkit for the clipped shapes and hexagons, **GSAP** for motion and plain JavaScript (the particles too).", "This chat is pre-written answers matched in your browser: no AI model, no server, nothing stored except two small settings."]; },
      chips: [{ label: "What is Alfuix?", ask: "What is Alfuix?" }] },

    // ---- education
    { id: "education", k: ["education", "degree", "university", "college", "study", "studied", "jamia", "jmi", "bachelor", "diploma", "qualification"],
      r: function () { return ["• **Bachelor of Computer Engineering**, Jamia Millia Islamia, New Delhi\n• **Diploma in Computer Engineering**, Jamia Millia Islamia (JMI), New Delhi"]; },
      chips: [{ label: "Certifications", ask: "What certifications do you have?" }, { label: "Education on the About page", go: "about:#education" }] },
    { id: "certs", k: ["certification", "certifications", "certificate", "certificates", "certified", "psm", "scrum master", "freecodecamp", "cssbattle", "google"],
      r: function () { return ["Certifications:", "• **Professional Scrum Master™ I (PSM I):** Scrum.org\n• **Top 100 CSS Developer:** CSSBattle.dev\n• Responsive Web Design: freeCodeCamp\n• JavaScript Algorithms & Data Structures: freeCodeCamp\n• HTML5 CSS and WordPress: TemplateMonster\n• The Online Marketing Fundamentals: Google"]; } },

    // ---- hiring & contact
    { id: "hire", k: ["hire", "hire you", "hiring", "available", "open to work", "job", "opportunity", "recruit", "recruiter", "roles", "position", "work with you", "work together", "freelance"],
      r: function () { return ["I'm open to **senior product and UI/UX design roles**, and to working with teams on complex products.", "• Open to: UI Design, UX Design, Product Design, UI Development, Product Development, UI Engineer\n• Best fit: data-heavy SaaS and enterprise platforms, from research and design systems to dashboards and front-end", "The quickest way to reach me: **" + EMAIL + "**"]; },
      chips: [C.email, C.resume, C.linkedin, { label: "🤝 Hire topic", topic: "hire" }] },
    { id: "contact", k: ["contact", "email", "mail", "reach", "reach you", "get in touch", "message", "phone", "whatsapp", "call", "number"],
      r: function () { return ["Email is best: **" + EMAIL + "**", "You'll also find me on LinkedIn, Dribbble, Behance and CSSBattle. I don't list a phone number on the site."]; },
      chips: [C.email, C.linkedin, { label: "Dribbble ↗", go: "https://dribbble.com/mohammad-azad" }, { label: "Behance ↗", go: "https://www.behance.net/iazad" }] },
    { id: "resume", k: ["resume", "résumé", "cv pdf", "download cv", "curriculum"],
      r: function () { return ["Here's my résumé (PDF): experience, skills and roles. 📄"]; }, chips: [C.resume, C.email] },
    { id: "social", k: ["linkedin", "dribbble", "behance", "github", "figma community", "social", "socials", "profiles", "instagram", "twitter"],
      r: function () { return ["Find me here:", "• LinkedIn: mohammad-azad\n• Dribbble: mohammad-azad\n• Behance: iazad\n• Figma Community: @iazad\n• CSSBattle: mohammad_azad\n• GitHub (Alfuix): alifrepo"]; },
      chips: [C.linkedin, { label: "Dribbble ↗", go: "https://dribbble.com/mohammad-azad" }, { label: "Behance ↗", go: "https://www.behance.net/iazad" }, { label: "CSSBattle ↗", go: "https://cssbattle.dev/player/mohammad_azad" }] },
    { id: "free", k: ["free", "is it free", "are your apps free", "cost", "paid", "price", "pricing", "open source", "license"],
      r: function () { return ["My own apps are free: **Vault Zero**, **Mizan** and **Alif** cost nothing and have no ads, and **Alfuix** is open source (MIT).", "Templates are sold on Gumroad and TemplateMonster. For design work, rates depend on the scope, so email **" + EMAIL + "**."]; },
      chips: [{ label: "📦 My products", topic: "products" }, { label: "Templates", ask: "Do you sell templates?" }, C.email] },
    { id: "salary", k: ["salary", "rate", "rates", "hourly", "how much do you charge", "charge", "expected salary", "package"],
      r: function () { return ["I don't publish rates or salary expectations here. Email **" + EMAIL + "** with the role or scope and I'll reply."]; }, chips: [C.email] },

    // ---- fun
    { id: "fact", fact: true, k: ["fun fact", "fact", "facts", "did you know", "surprise me", "something interesting", "trivia", "random", "tell me something"] }
  ];

  // ------------------------------------------------------------------ projects: one entry per page, matched like an FAQ
  // the answer is a short card + a link chip to the page
  var PROJECTS = [
    { n: "Security Maturity Assessment", k: ["security maturity", "maturity assessment", "assessment", "security assessment"], t: "work", href: "portfolio/security-assessment-management/", d: "An enterprise web app that replaced email and Excel for assessing 100+ government departments. I was UX/UI lead: research, IA, a 9-step approval workflow, a 6-step wizard, the design system and 49 screens in Figma. Arabic-first with English." },
    { n: "Mahavedh", k: ["mahavedh", "farmers", "farmer", "agriculture", "social media for farmers"], t: "work", href: "portfolio/social-media-for-farmers/", d: "A professional network for India's farmers, like LinkedIn: feed, network, live mandi prices, crop advisory, weather and farm mapping. I designed 50 screens in Adobe XD and built the front end in Ionic. English, Hindi and Marathi." },
    { n: "Assets Management System", k: ["assets management", "asset management", "assets", "irecord", "inventory"], t: "work", href: "portfolio/assets-management-system/", d: "A role-based web app (iRecord) to request, approve and track every company asset. Four roles across 16 key screens. UX, UI and UI development by me, with React, Bootstrap and Chart.js." },
    { n: "Attendance Management System", k: ["attendance", "punch", "shift", "leave", "time off"], t: "work", href: "portfolio/attendance-management-system/", d: "A mobile app to punch in and out, fix a missed punch and check shifts, overtime and leave. 17 key screens in five flows, each in dark and light. UX/UI by me; another team built it in Flutter." },
    { n: "AI Document Chat", k: ["ai document chat", "document chat", "chat with pdf", "talk to documents"], t: "work", href: "portfolio/ai-document-chat/", d: "A chat interface for talking to documents: upload a PDF, ask in plain language, get answers with citations. Light and dark themes. UX and UI by me." },
    { n: "Bayt", k: ["bayt", "company workspace", "intranet", "workspace", "social network"], t: "work", href: "portfolio/bayt-company-workspace/", d: "An organisation's central system and social network: one sign-in to 20+ company apps, team spaces, personal pages with a page builder, projects, tasks and support. UX and UI by me." },
    { n: "beDigital", k: ["bedigital", "business card", "business cards", "vcard", "qr"], t: "work", href: "portfolio/beDigital/", d: "A mobile app for digital business cards: design a vCard, share it by QR code or phone handshake, and keep every customer's card in one place. UX research, UI and front-end by me." },
    { n: "Case Management System", k: ["case management", "cases", "misconduct", "bribery", "inspectors"], t: "work", href: "portfolio/case-management-system/", d: "A case management system for reports of abuse, theft, bribery and misconduct, from recording the case to the managers' decision. Every status tracked, in Arabic. UX and UI by me." },
    { n: "Livery", k: ["livery", "delivery riders", "rider", "riders", "parcel", "courier", "delivery app"], t: "work", href: "portfolio/delivery-riders/", d: "A mobile app for parcel delivery riders: take several orders, ride one route for all of them, prove each drop and track earnings shift by shift. UX research and UI by me." },
    { n: "iTracker", k: ["itracker", "facility", "facility management", "access management", "turnstile", "visitors access"], t: "work", href: "portfolio/facility-management/", d: "Facility access management for staff, contractors and visitors, with time rules, turnstiles, guards, doors and cameras tracked. It replaced paper and email. UX and UI by me." },
    { n: "Food on Wheel", k: ["food on wheel", "food truck", "food trucks", "karts", "kart"], t: "work", href: "portfolio/food-on-wheel/", d: "A mobile app that puts nearby food trucks and fruit and vegetable karts on a map, with menus, reviews and a 'raise your hand' to make one stop at your door. UX and UI by me." },
    { n: "Indija", k: ["indija", "furniture", "furniture store"], t: "work", href: "portfolio/furniture-ecommerce-store/", d: "A B2C furniture store for India, built on research with 15 shoppers: rooms and collections, clear product pages, a short checkout and order tracking. UX research, UI and front-end by me." },
    { n: "Jaye", k: ["jaye", "home food", "home cooks", "homemade", "home food delivery"], t: "work", href: "portfolio/home-food-delivery/", d: "Home cooks and their neighbours, in three mobile apps for the diner, the cook and the rider. Healthy homemade food, and work for women cooking from home. UX research, UI and front-end by me." },
    { n: "iMonitor", k: ["imonitor", "command centre", "command center", "transport assets", "3d map", "control room"], t: "work", href: "portfolio/iMonitor/", d: "The control and command centre for a city's transport assets: buildings, buses, taxis, metro and boats on a live 3D map, video monitoring, 24/7 alerts, patrol dispatch and its own HQ in 3D. UX and UI by me." },
    { n: "iRecruite", k: ["irecruite", "irecruit", "recruitment", "hr portal", "candidates", "hiring portal"], t: "work", href: "portfolio/iRecruite/", d: "A recruitment portal: a six-level approval hierarchy, security checks against watch and banned lists, panel interviews and an SLA trail on every request. UX and UI by me." },
    { n: "Projects", k: ["project management", "gantt", "timesheet", "timesheets", "help desk", "kanban"], t: "work", href: "portfolio/project-management/", d: "One portal for delivering projects and supporting users: boards, Gantt, time tracking, team capacity, reports and a help desk with an SLA on every ticket. UX and UI by me." },
    { n: "Security Risk", k: ["security risk", "cyber", "cybersecurity", "attacks", "hacking", "vulnerabilities"], t: "work", href: "portfolio/security-risk-management/", d: "The command view of an organisation's digital security: attacks by country, type and source, every risk scored, assigned and tracked to closed, with each team's SLA. UX and UI by me." },
    { n: "Skymet & Mahavedh", k: ["weather", "forecast", "weather stations", "weather data", "skymet project", "skymet website"], t: "work", href: "portfolio/skymet-weather-forecast/", d: "One weather company, two products: Skymet's public forecast site, and Mahavedh's data platform fed by 20,000+ automatic weather stations across India. UX and UI by me." },
    { n: "Tickly", k: ["tickly", "ticket", "tickets", "ticketing", "support system"], t: "work", href: "portfolio/tickly-support-ticket-system/", d: "A support and ticketing platform: raise a ticket in three steps, route it to the right team, follow every transaction and see the team's activity live. UX and UI by me." },
    { n: "Visitor Monitoring", k: ["visitor monitoring", "visitor", "visitors", "heatmap", "threat level"], t: "work", href: "portfolio/visitor-monitoring-system/", d: "A security command centre for a sensitive site: every visitor, contractor and car in and out, a live heatmap, one threat level and emergency alerts that take over the wall. UX and UI by me." },
    { n: "aConic Admin", k: ["aconic", "admin template", "admin dashboard template"], t: "products", href: "templates/aconic-admin/", d: "An admin dashboard HTML template for eCommerce, learning, hospital and content management. Designed and built by me; live preview available." },
    { n: "Butterfly", k: ["butterfly", "cosmetic", "cosmetics", "beauty"], t: "products", href: "templates/butterfly-cosmetic-eCommerce-website/", d: "An elegant e-commerce website for cosmetic and beauty brands, with eight home pages from one kit. Designed and built by me." },
    { n: "Travel Engine", k: ["travel engine", "travel", "booking", "flights", "hotels"], t: "products", href: "templates/travel-booking-system/", d: "A travel booking HTML template for flights, hotels, holidays, buses and cars, with seat selection and agent accounts. Designed and built by me; live preview available." }
  ];

  // ------------------------------------------------------------------ long shared answers (referenced as "__name")
  var BLOCKS = {
    career: ["My career journey, newest first:", "• **Sep 2026 – now · Reach Employment Service LLC** (client RTA Dubai): Senior UI/UX Designer, Dubai\n• **Jan 2023 – Aug 2026 · CNS Dubai** (client RTA Dubai): Senior UI/UX Designer, Dubai\n• **Aug 2021 – Jan 2023 · Skymet Weather:** Team Lead – Product Design, Noida\n• **Dec 2013 – Aug 2021 · Ams Softech:** UI/UX Designer, Delhi\n• **Independent · alfuix.com:** Founder & Lead Architect"],
    ai: ["I work **AI-native**: AI is part of how I design and build, not a gimmick.", "• **Tools:** Antigravity, Claude Code & Design, Gemini and Figma AI\n• **Design:** AI product experiences, human-AI interaction and AI interface patterns\n• **Build:** I shipped **Vault Zero** and **Mizan** solo with Antigravity as a pair-programmer", "AI speeds up the making. The thinking, the decisions and the quality bar stay human."],
    awards: ["**18+ design awards**, including:", "• **CSS Design Awards:** Best UI Design, Best UX Design, Best Innovation and Special Kudos — for both the portfolio and Inside the Burj Al Arab\n• **Web Guru Awards:** Guru of the Day for the portfolio, the Burj Al Arab story, Ocean Run and KogBee, plus Guru of the Month for the Burj Al Arab story\n• **Astonishing Awards:** Site of the Day for the portfolio, the Burj Al Arab story, Ocean Run and KogBee\n• **CSS Winner:** CSSW Star (Inside the Burj Al Arab)"],
    templates: ["I also make templates:", "• **aConic Admin:** admin dashboard HTML template\n• **Butterfly:** cosmetics e-commerce website\n• **Travel Engine:** travel booking template", "You can get templates and design files on my **Gumroad** store and my **TemplateMonster** author page."]
  };

  // ------------------------------------------------------------------ "did you know" cards (like KogBee's bee facts) – all from the site
  var NOTES = [
    "The **Burj Al Arab** 3D story has **no 3D model file**: the hotel, interiors, coast and wildlife are all built in code with three.js.",
    "**Ocean Run** has no sound files. The surf and seagulls are synthesised live with the Web Audio API.",
    "Every shape in **Alfuix** is one **24-point clip-path polygon**, moved by CSS variables. This chat window is made of them.",
    "**Vault Zero** stretches your master password with **100,000 rounds** of PBKDF2 before AES-256-GCM encryption, and never goes online for your data.",
    "**Alif** has **100K+ downloads** and a **5.0 rating** on Google Play, with no ads at all.",
    "**Mizan** tracks Zakat on each gold and silver wealth with its **own lunar Hawl**, and can print a 16-character emergency paper key.",
    "Mohammad is in the **Top 100 CSS developers** on CSSBattle.",
    "**Skymet & Mahavedh** is fed by **20,000+** of the company's own automatic weather stations across India.",
    "In the **Security Maturity Assessment**, every return is partial: only the flagged items reopen, so nobody redoes finished work.",
    "The Burj Al Arab camera flies through **43 stops**, from a turning globe to a helicopter landing on the helipad.",
    "In **Mahavedh**, each farmer picks the **seven widgets** their home screen shows.",
    "Mohammad's motto: **\"Work for money. Design for decisions.\"**"
  ];

  var FALLBACKS = [
    ["Hmm, that one isn't in my notes yet 🤔 I only know what's on this site.", "Try one of these, or ask the real me by email:"],
    ["I'm a scripted twin, so I might have missed what you meant. 🙈", "Here's what I can talk about:"],
    ["That's outside my pre-written answers. 📝", "Maybe one of these helps?"]
  ];

  var INTRO_FIRST = [
    "Hi! 👋 I'm **Azad AI**, Mohammad Azad's digital twin.",
    "I can tell you about my **career**, **case studies**, **products**, **awards** and how to **work with me**. Every answer comes from this site.",
    "Where shall we start?"
  ];
  var INTRO_BACK = ["Welcome back! 👋 What would you like to know this time?"];
  // the welcome questions live in the suggestion slider above the input (no separate welcome block)
  var INTRO_CHIPS = [
    { label: "👤 Who is Mohammad?", ask: "Who is Mohammad Azad?" },
    { label: "🗂️ Show me your best work", ask: "Show me your best work" },
    { label: "✨ How do you use AI?", ask: "How do you use AI?" },
    { label: "🤝 Are you open to work?", ask: "Are you open to work?" },
    { label: "💼 Career journey", ask: "Tell me about your career" },
    { label: "📦 Your products", ask: "What products have you built?" },
    { label: "🏆 Awards", ask: "What awards have you won?" },
    { label: "💻 Do you code?", ask: "Do you code?" },
    C.resume,
    C.topics,
    C.note
  ];
  var NAV_CHIPS = [
    { label: "Who are you?", ask: "Who is Mohammad Azad?" },
    C.work,
    { label: "📦 Products", ask: "What products have you built?" },
    { label: "🏆 Awards", ask: "What awards have you won?" },
    C.topics,
    C.email
  ];
  var STOP = "a an the is are am was were be been do does did i me my you your we our it its this that to of in on for with and or can could would should will what whats how why who when where which there here please tell about know want like just so if any some get got have has mohammad azad".split(" ");

  window.AZC_DATA = {
    EMAIL: EMAIL, RESUME: RESUME, HOME: HOME, TOPICS: TOPICS, INTENTS: INTENTS, PROJECTS: PROJECTS, BLOCKS: BLOCKS,
    NOTES: NOTES, FALLBACKS: FALLBACKS, INTRO_FIRST: INTRO_FIRST, INTRO_BACK: INTRO_BACK, INTRO_CHIPS: INTRO_CHIPS,
    NAV_CHIPS: NAV_CHIPS, STOP: STOP, C: C
  };
})();
