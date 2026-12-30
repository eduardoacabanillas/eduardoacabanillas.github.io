/* Browser tests for the portfolio.
   Run everything: node tests/site.test.js
   Run some groups: node tests/site.test.js terminal skills */
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");

const root = path.join(__dirname, "..");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".pdf": "application/pdf", ".xml": "application/xml", ".txt": "text/plain" };
const server = http.createServer((req, res) => {
  const file = path.join(root, path.normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
  /* Like GitHub Pages: a folder without the slash at the end is sent on, and an unknown address shows 404.html */
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) return res.writeHead(301, { Location: req.url + "/" }).end();
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404, { "Content-Type": "text/html" }).end(fs.readFileSync(path.join(root, "404.html")));
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(fs.readFileSync(file));
});

/* The projects in their order: id, address, kind */
const pages = [
  ["command-center", "sortation-command-center", "software"], ["network", "secure-network-architecture", "design"], ["governance", "cybersecurity-governance", "design"],
  ["defender", "defender-incident-response", "operations"], ["cloudtrail", "aws-cloudtrail", "operations"], ["llmnr", "wireshark-analysis", "forensics"],
  ["phishing", "phishing-incident-response", "operations"], ["forensics", "digital-forensics", "forensics"]
];
const at = id => `projects/${pages.find(p => p[0] === id)[1]}/`;

let failed = 0;
const errors = [];
function check(name, ok, info = "") {
  if (!ok) failed++;
  console.log(ok ? "PASS" : "FAIL", name, info);
}

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const open = async ({ to = "", ...options } = {}) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...options });
    const page = await context.newPage();
    page.on("console", m => ["error", "warning"].includes(m.type()) && !m.text().includes("GPU stall due to ReadPixels") /* note from the test browser about screenshots */ && errors.push(m.text()));
    /* When the test browser is busy it skips the animation between two pages and reports that. The page change itself is checked in "around". */
    page.on("pageerror", e => /ViewTransition opt-in disabled/.test(e.message) || errors.push(page.url() + " " + e.message));
    page.on("response", r => r.status() >= 400 && errors.push(r.status() + " " + r.url()));
    page.on("request", r => !r.url().startsWith(url) && !r.url().startsWith("data:") && errors.push("outside request " + r.url()));
    await page.goto(url + to);
    return page;
  };

  /* The test browser has no graphics card, so pretend it does when a live scene is needed */
  const card = page => page.addInitScript(() => { const get = WebGLRenderingContext.prototype.getParameter; WebGLRenderingContext.prototype.getParameter = function (k) { return k === 37446 ? "card" : get.call(this, k); }; });
  const jump = (page, sel, up = 90) => page.evaluate(([sel, up]) => { scrollBy({ top: document.querySelector(sel).getBoundingClientRect().top - up, behavior: "instant" }); }, [sel, up]);
  /* On the replay pages the film is by itself one screen below the title */
  const second = page => page.evaluate(() => scrollTo({ top: document.querySelector(".cinema > .title").offsetHeight, behavior: "instant" }));
  const until = (page, f, arg, timeout = 8000) => page.waitForFunction(f, arg, { timeout }).then(() => true, () => false);

  const runsOff = () => {
    const bad = [...document.querySelectorAll("body *")].filter(e => {
      if (e.closest(".screen, .skip, svg, .scene, .stage, .set, .pic, #events, .deck, nav:not(.open), .tools-bar, .tips, .rail, .strip, .views, .steps, .hide") || e.closest("thead") && getComputedStyle(e.closest("thead")).clipPath !== "none") return false;
      const r = e.getBoundingClientRect();
      return r.width && (r.right > innerWidth + 1 || r.left < -1 || e.matches("h1, h2, h3, h4, p, dt, dd, th, td, .btn") && !e.closest(".fold") && e.clientWidth && e.scrollWidth > e.clientWidth + 1);
    }).map(e => e.tagName + "." + e.className + " " + e.textContent.trim().slice(0, 24));
    return [document.documentElement.scrollWidth - innerWidth, ...bad.slice(0, 4)];
  };

  async function layout(widths) {
    for (const width of widths) {
      const page = await open({ viewport: { width, height: 800 }, reducedMotion: "reduce" });
      await page.waitForSelector(".board .hub", { state: "attached" }); await page.waitForSelector("#term-here .term");
      const wide = await page.evaluate(runsOff);
      check(`nothing runs off the screen at ${width}px`, wide.length === 1 && wide[0] <= 0, wide.length > 1 ? wide.join(" ") : "");
      /* All nine badges load and stand on one line above their text. In one row they get larger toward the middle, in three rows they share one size. */
      await page.evaluate(() => Promise.all([...document.querySelectorAll(".certs img, .wgu img")].map(i => { i.loading = "eager"; return i.decode(); })));
      const badges = await page.$$eval(".certs li", all => all.map(li => { const box = e => e.getBoundingClientRect(), q = box(li.querySelector(".medal img")), r = box(li), t = document.createRange(); t.selectNodeContents(li.querySelector("h3")); const h = t.getBoundingClientRect(); return { size: Math.round(q.width), square: Math.abs(q.width - q.height) < 1, left: q.left, right: q.right, floor: Math.round(q.bottom), name: h.right <= r.right + 9 && h.left >= r.left - 9 && h.top >= q.bottom, at: [h.left, h.right, Math.round(h.top)] }; }));
      const sizes = badges.map(b => b.size), one = width > 1000, rows = one ? [badges] : [0, 3, 6].map(i => badges.slice(i, i + 3));
      const grows = one ? sizes.every((s, i) => s === sizes[8 - i] && (!i || i > 4 || s >= sizes[i - 1])) && sizes[4] > sizes[0] : new Set(sizes).size === 1;
      check(`nine badges stand on ${rows.length === 1 ? "one floor" : "three floors"} at ${width}px`, badges.length === 9 && grows && sizes[0] >= 64 && badges.every(b => b.square && b.name && b.left >= 0 && b.right <= width) && rows.every(r => r.every(b => Math.abs(b.floor - r[0].floor) < 2) && r.every((b, i) => !i || b.left >= r[i - 1].right && b.at[0] > r[i - 1].at[1])), sizes.join());
      /* No two areas on the skills map may touch, and no two labels on a case picture */
      const touch = await page.evaluate(() => {
        const all = [...document.querySelectorAll(".board .hub")].filter(b => b.offsetParent).map(b => [b.textContent, b.getBoundingClientRect()]), bad = [];
        all.forEach(([a, r], i) => all.slice(i + 1).forEach(([b, q]) => { if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) bad.push(a + " / " + b); }));
        return [all.length, ...bad];
      });
      check(`labels on the skills map don't touch at ${width}px`, touch.length === 1 && touch[0] === 8, touch.slice(0, 4).join(", "));
      /* The projects: one that fills the window with its words clear of the row below, or a row to swipe through */
      const bad = await page.evaluate(async wide => {
        const box = e => e.getBoundingClientRect(), $ = s => document.querySelector(s), all = [...document.querySelectorAll("#gallery > li")], picks = [...document.querySelectorAll("#strip button")], bad = [], beat = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (!wide) $("#projects").scrollIntoView({ behavior: "instant" });
        for (const [i, li] of all.entries()) {
          picks[i].click(); await beat(); const words = box(li.querySelector(".about")), card = box(li), dot = box(picks[i]), name = li.id + ": ";
          if (!li.matches(".now") || picks[i].getAttribute("aria-current") !== "true" || document.querySelectorAll("#gallery .now, #strip [aria-current]").length !== 2) bad.push(name + "not shown");
          if (dot.width < 24 || dot.height < 24 || dot.left < 0 || dot.right > innerWidth) bad.push(name + "small button");
          if (wide) { const pin = box($(".pin")); if (Math.abs(pin.top) > 1 || Math.abs(pin.height - innerHeight) > 1) bad.push(name + "does not fill the window"); if (words.top < box($(".pin h2")).bottom + 4 || words.bottom > box($("#strip")).top - 8) bad.push(name + "words do not fit"); }
          else { if (words.top < card.top + 60 || words.bottom > card.bottom || words.left < card.left || words.right > card.right) bad.push(name + "words do not fit"); if (i < 7 && (card.left < -1 || card.right > innerWidth + 1)) bad.push(name + "not in the middle"); }
          for (const e of li.querySelectorAll("h3, p, a")) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) bad.push(name + "text is cut off");
        }
        return bad;
      }, width > 1000);
      check(`every project ${width > 1000 ? "fills the window" : "has its place in the row"} at ${width}px`, !bad.length, bad.slice(0, 4).join(" | "));
      await page.context().close();
    }
  }

  /* Every project page at several widths */
  async function wide(widths) {
    await Promise.all(pages.map(async ([id]) => {
      const page = await open({ to: at(id), reducedMotion: "reduce", viewport: { width: 1366, height: 800 } }), out = [];
      await page.waitForTimeout(700); await page.evaluate(() => { for (const d of document.querySelectorAll(".more")) d.open = true; });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 800 }); await page.waitForTimeout(150);
        const bad = await page.evaluate(runsOff);
        if (bad.length > 1 || bad[0] > 0) out.push(width + ": " + bad.join(" "));
        /* The labels on the picture stay on the screen and apart from each other, and the picture doesn't cover the facts above it */
        out.push(...await page.evaluate(width => {
          const all = [...document.querySelectorAll(".shot span")].filter(b => b.offsetParent && getComputedStyle(b).visibility === "visible").map(b => [b.textContent, b.getBoundingClientRect()]), bad = [];
          all.forEach(([a, r], i) => { if (r.left < 0 || r.right > innerWidth) bad.push(`${width}: ${a} is cut off`); all.slice(i + 1).forEach(([b, q]) => { if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) bad.push(`${width}: ${a} touches ${b}`); }); });
          const sheet = document.querySelector(".sheet").getBoundingClientRect(), view = document.querySelector(".explorer .screen");
          if (view) { const v = view.getBoundingClientRect(); if (v.top < sheet.bottom - 1 && v.bottom > sheet.top && v.left < sheet.right && v.right > sheet.left) bad.push(width + ": the picture covers the facts"); }
          return bad;
        }, width));
      }
      check(`${at(id)} fits at ${widths.join(", ")}px`, !out.length, out.slice(0, 5).join(" | "));
      await page.context().close();
    }));
  }

  async function first() {
    for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080], [1280, 720], [1100, 768]]) {
      const page = await open({ viewport: { width, height } });
      const low = await page.evaluate(() => Math.max(...[...document.querySelectorAll("h1, .hero .actions, .creds")].map(e => e.getBoundingClientRect().bottom)));
      check(`name, buttons and qualifications fit the first screen at ${width}x${height}`, low <= height, Math.round(low));
      await page.context().close();
    }
    const page = await open({ viewport: { width: 390, height: 844 } });
    /* The credential cards: side by side on a computer, below each other on a phone, never over the video wall */
    const cards = () => page.$$eval(".creds a", all => all.map(a => { const r = a.getBoundingClientRect(), cut = [...a.children].filter(c => c.scrollWidth > c.clientWidth + 1).length; return { to: a.getAttribute("href"), name: a.textContent.replace(/\s+/g, " ").trim(), left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), height: Math.round(r.height), cut }; }));
    const phone = await cards();
    check("three credential cards with the right words and links", phone.map(c => c.to + " " + c.name).join("|") === "#education B.S. Cybersecurity & Information Assurance Western Governors University Completed November 2026|#education M.S. Cybersecurity & Information Assurance Western Governors University Admitted · January 2027|#certifications 9 Certifications A+, Network+, Security+, CySA+, PenTest+ and more", JSON.stringify(phone.map(c => c.name)));
    const tight = []; for (const width of [320, 360, 375, 390, 760]) { await page.setViewportSize({ width, height: 844 }); await page.waitForTimeout(80); const c = await cards(); if (!c.every((x, i) => !x.cut && x.left === c[0].left && x.right <= width && (!i || x.top >= c[i - 1].top + c[i - 1].height + 8))) tight.push(width + " " + JSON.stringify(c)); }
    check("the credential cards stand below each other on a phone, with nothing cut off", !tight.length, tight.join(" | "));
    const wide = []; for (const [width, height] of [[761, 1000], [768, 1024], [820, 1180], [1000, 768], [1001, 768], [1101, 768], [1366, 768], [1440, 900], [1920, 1080]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(80); const c = await cards(); if (!c.every(x => !x.cut && x.top === c[0].top && x.height === c[0].height && x.height < 170)) wide.push(width + " " + JSON.stringify(c)); }
    check("the credential cards stand side by side from a tablet up, equally tall and compact", !wide.length, wide.join(" | "));
    for (const [i, id] of [[0, "education"], [1, "education"], [2, "certifications"]]) { await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.click(`.creds li:nth-child(${i + 1}) a`); const there = await until(page, id => { const y = document.querySelector("#" + id + " h2").getBoundingClientRect().top; return location.hash === "#" + id && y > 0 && y < innerHeight * .6; }, id, 4000); check(`credential card ${i + 1} leads to ${id}`, there); }
    /* The video wall: one screen for each project, in the order of the cards, free to be clicked at every size */
    const wall = await page.evaluate(() => { const to = s => [...document.querySelectorAll(s)].map(a => a.getAttribute("href")).join(); return { same: to(".wall a") === to("#gallery a"), names: [...document.querySelectorAll(".wall a")].map(a => a.textContent).join() }; });
    check("the video wall has a screen for each project, in the same order", wall.same && wall.names === "Command Center,Network Architecture,Risk Management,Endpoint Response,CloudTrail in Splunk,Wireshark Analysis,Phishing Response,Windows Forensics", wall.names);
    const blocked = [];
    for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1001, 768], [1024, 768], [1100, 900], [1180, 820], [1280, 720], [1280, 1024], [1366, 768], [1366, 1024], [1440, 900], [1512, 982], [1920, 1080], [2560, 1440]]) {
      await page.setViewportSize({ width, height }); await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(120);
      const free = () => page.$$eval(".wall a", all => all.filter(a => { const r = a.getBoundingClientRect(); return r.width < 24 || r.height < 24 || r.left < 0 || r.right > innerWidth || document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== a; }).map(a => a.textContent));
      /* The step before may still be scrolling */
      let bad = await free(); for (let k = 0; k < 20 && bad.length; k++) { await page.waitForTimeout(100); await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); bad = await free(); }
      if (bad.length) blocked.push(width + ": " + bad.join());
    }
    check("every screen of the wall can be clicked at every size", !blocked.length, blocked.join(" | "));
    await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(150);
    check("both main buttons fit the first screen on a phone", await page.$$eval(".hero .actions .btn", b => b.length === 2 && b.every(x => x.getBoundingClientRect().bottom < innerHeight)));
    await page.context().close();
  }

  async function menu() {
    const page = await open();
    await page.waitForSelector("#skillbox.ready", { state: "attached" });
    for (const id of ["about", "projects", "skills", "experience", "certifications", "education", "contact", "home"]) {
      await page.click(`#nav a[href="#${id}"]`);
      const there = await until(page, id => {
        const top = (id === "home" ? document.getElementById(id) : document.querySelector(`#${id} h2`)).getBoundingClientRect().top;
        return document.querySelector("#nav [aria-current]")?.hash === "#" + id && top > -20 && top < innerHeight * .5;
      }, id);
      check(`menu link ${id} goes there and is marked`, there);
    }
    check("the menu is in the right order", await page.$$eval("#nav a", a => a.map(x => x.textContent).join()) === "Home,About Me,Projects,Skills,Experience,Certifications,Education,Contact");
    await page.evaluate(() => document.getElementById("overview").scrollIntoView({ behavior: "instant" })); check("nothing is marked at the Overview, which is not in the menu", await until(page, () => !document.querySelector("#nav [aria-current]")));
    await page.focus("#nav a:first-child"); await page.keyboard.press("Tab"); await page.keyboard.press("Enter"); check("About Me opens with the keyboard", await until(page, () => location.hash === "#about" && document.querySelector("#nav [aria-current]")?.hash === "#about"));
    const [file] = await Promise.all([page.waitForEvent("download"), page.click("#contact a[download]")]);
    check("resume download from Contact", fs.readFileSync(await file.path()).subarray(0, 4).toString() === "%PDF", file.suggestedFilename());
    const dead = await page.$$eval('a[href^="#"]', a => a.filter(x => !document.getElementById(x.hash.slice(1))).map(x => x.hash));
    check("links inside the page", !dead.length, dead.join());
    const out = await page.$$eval('a[href^="http"]', a => a.filter(x => x.target !== "_blank" || !x.rel.includes("noopener") || x.getAttribute("aria-describedby") !== "new-tab").map(x => x.href));
    check("outside links open in a new tab and say so", !out.length, out.join());
    const verify = await page.$$eval(".certs a", a => a.map(x => x.href));
    check("seven different Verify links", verify.length === 7 && new Set(verify).size === 7 && verify.every(v => /^https:\/\/cp\.certmetrics\.com\/comptia\/en\/public\/verify\/credential\//i.test(v)));
    const say = await page.evaluate(() => ({ certs: document.querySelectorAll(".certs li").length, proof: document.querySelector(".creds").textContent, tally: [...document.querySelectorAll(".feats b")].map(b => b.textContent).join() }));
    const count = await open({ to: at("command-center"), reducedMotion: "reduce" }); await count.waitForSelector("#cells i");
    const tests = await count.evaluate(() => [document.querySelectorAll("#cells i").length, document.querySelector(".tests b").textContent, ...[...document.querySelectorAll(".access li")].map(l => l.querySelectorAll(".dots i").length === +l.querySelector("b").textContent)].join());
    await count.context().close();
    const inside = (id, words) => fs.readFileSync(path.join(root, at(id), "index.html"), "utf8").includes(words);
    check("the numbers match on the homepage and the project pages", tests === "183,183,true,true,true" && say.certs === 9 && /9 Certifications/.test(say.proof) && say.tally === "183,9,4,032,100+" && inside("cloudtrail", "4,032 CloudTrail events") && inside("forensics", "10 pieces of potential forensic evidence"), tests + " " + JSON.stringify(say));
    const art = await page.$$eval(".certs img, .wgu img", i => i.map(x => x.getAttribute("src")));
    check("each badge has its own file, stored with the site", new Set(art).size === 10 && art.every(a => /^badges\/[a-z0-9-]+\.(webp|svg)$/.test(a)));
    check("only the seven CompTIA badges link to a record", await page.$$eval(".certs li", l => l.map(x => !!x.querySelector("a")).join()) === "true,true,false,true,true,true,true,true,false");
    await page.context().close();
  }

  async function projects() {
    const page = await open({ to: at("command-center") }), buttons = page.locator("#views button");
    await page.locator("#screen").scrollIntoViewIfNeeded();
    for (let i = 0; i < 6; i++) {
      await buttons.nth(i).click();
      await page.waitForTimeout(950);
      const v = await page.evaluate(() => {
        const s = document.getElementById("screen").getBoundingClientRect(), img = document.querySelector("#screen img:not([hidden])"), r = img.getBoundingClientRect();
        return { full: r.left <= s.left + 2 && r.right >= s.right - 2 && r.top <= s.top + 2 && r.bottom >= s.bottom - 2, loaded: img.naturalWidth > 1900, link: document.getElementById("view-full").getAttribute("href") === img.getAttribute("src"), on: document.querySelectorAll("#views [aria-pressed=true]").length };
      });
      check(`screenshot view ${i + 1} fills its frame`, v.full && v.loaded && v.link && v.on === 1, JSON.stringify(v));
    }
    const trail = await open({ to: at("cloudtrail") });
    /* The replay names only what the page itself says: each stage has its finding, its technique and its mitigation */
    const told = () => trail.$$eval("#read p", all => all.map(p => p.textContent)), facts = await trail.evaluate(() => [[...document.querySelectorAll("#findings tbody tr")].map(r => [...r.cells].map(c => c.textContent.trim())), [...document.querySelectorAll("#prevention dt")].map(d => d.textContent)]);
    for (let i = 0; i < 5; i++) {
      await trail.click(`#steps button:nth-child(${i + 1})`); await trail.waitForFunction(i => document.querySelector(`#steps button:nth-child(${i + 1})`).getAttribute("aria-pressed") === "true", i, { timeout: 5000 }).catch(() => {});
      const say = await told(), [name, finding, technique] = facts[0][i] ?? [], good = i === 4 ? say.join() === "Result Illustrated attack sequence across the full dataset, reconstructed from account compromise to persistent access." : await trail.textContent(`#steps button:nth-child(${i + 1})`) === name && say[0] === "Finding " + finding && say[1] === "MITRE ATT&CK " + technique && say[2].startsWith("Mitigation ") && say[2].slice(11).split(", ").every(m => facts[1].includes(m));
      check(`replay stage ${i + 1}`, good && await trail.locator("#steps [aria-pressed=true]").count() === 1, say.join(" / "));
    }
    check("the last stage ends the replay", (await trail.textContent("#play")).trim() === "Play Again");
    /* Play runs through the stages by itself, Pause stops it, and Play goes on from there */
    const at2 = () => trail.$$eval("#steps button", all => all.reduce((s, b) => s + (+b.style.getPropertyValue("--done") || 0), 0)), word = async () => (await trail.textContent("#play")).trim();
    await trail.focus("#play"); await trail.keyboard.press("Enter"); await trail.waitForFunction(() => document.querySelector("#steps button:nth-child(2)").getAttribute("aria-pressed") === "true", null, { timeout: 25000 }).catch(() => {});
    const ran = await at2(), named = await word(); await trail.keyboard.press("Enter"); await trail.waitForTimeout(100); const held = await at2(); await trail.waitForTimeout(500); const kept = await at2();
    check("Play runs from stage to stage, and Pause holds it", ran > .9 && ran < 2 && named === "Pause" && held === kept && await word() === "Play", [ran, named, held, kept, await word()].join());
    await trail.keyboard.press("Enter"); await trail.waitForTimeout(700); check("and Play goes on from the same place", await at2() > kept && await word() === "Pause");
    await trail.context().close();
    const calm = await open({ to: at("cloudtrail"), reducedMotion: "reduce" }), shot = () => calm.$eval("#events", c => c.toDataURL()); await calm.waitForTimeout(900);
    await second(calm); await calm.waitForTimeout(1500);
    check("with reduced motion the replay waits for the visitor", await calm.$$eval("#read p", all => all.map(p => p.textContent).join()) === "Illustrated attack sequence across the full dataset, queried in Splunk Enterprise with SPL." && (await calm.textContent("#play")).trim() === "Play Attack Replay" && !await calm.$("#steps [aria-pressed=true]"));
    const flat = await shot(); await calm.click("#play"); await calm.waitForTimeout(400); const one = await shot(); await calm.waitForTimeout(500);
    check("with reduced motion the replay is a row of still pictures", flat !== one && one === await shot() && await calm.getAttribute("#steps button:nth-child(1)", "aria-pressed") === "true");
    await calm.waitForTimeout(2900); check("and goes on to the next one by itself", one !== await shot() && await calm.getAttribute("#steps button:nth-child(2)", "aria-pressed") === "true");
    /* It starts by itself, but only once it is in view, and it leaves the page where it is */
    const self = await open({ to: at("cloudtrail"), viewport: { width: 390, height: 640 } }), state = () => self.evaluate(() => [document.querySelector("#play").textContent.trim(), !!document.querySelector("#steps [aria-pressed=true]"), document.querySelector("#read").getAttribute("aria-live"), Math.round(scrollY)].join());
    await self.waitForTimeout(1800); const before = await state(); await second(self); const y = await self.evaluate(() => Math.round(scrollY));
    await self.waitForFunction(() => document.querySelector("#play").textContent.trim() === "Pause", null, { timeout: 8000 }).catch(() => {}); await self.waitForTimeout(400); const after = await state();
    check("the replay starts by itself once it is in view", before === "Play Attack Replay,false,,0" && after === `Pause,true,off,${y}`, before + " / " + after);
    await self.click("#play"); await self.waitForTimeout(1500); check("and stays paused once the visitor pauses it", await state() === `Play,true,,${y}`, await state());
    await self.context().close();
    /* In the last picture no name covers another, and none leaves the picture */
    const names = await calm.evaluate(async () => {
      await document.fonts.ready; const { createField } = await import("/js/field.js"), bad = [];
      for (const [wide, high] of [[320, 250], [360, 280], [390, 300], [390, 480], [480, 360], [600, 480], [699, 520], [700, 520], [760, 640], [820, 760], [844, 340], [1024, 380], [1240, 480], [1366, 500], [1440, 640], [1920, 800], [2560, 1100]]) {
        const c = document.createElement("canvas"); c.style.cssText = `position:absolute;left:0;top:0;width:${wide}px;height:${high}px`; document.body.append(c);
        const all = createField(c, [...document.querySelectorAll("#findings tbody tr")].map(r => [r.cells[0].textContent.trim(), r.cells[2].textContent.trim().split(" ")[0]])).labels(); c.remove();
        if (all.length !== 4 || all.some((a, i) => a.left < 0 || a.left + a.wide > wide || a.top < 0 || all.slice(i + 1).some(b => a.left < b.left + b.wide && b.left < a.left + a.wide && a.top < b.top + b.tall && b.top < a.top + a.tall))) bad.push(wide + "x" + high);
      }
      return bad.join();
    });
    check("the names of the four stages never cover each other", names === "", names);
    await calm.context().close();
    /* The two other replays: the stages are the steps written below the film, and their texts always stay in view */
    await Promise.all([["llmnr", "wire", 4, "Play Attack Replay"], ["phishing", "mail", 5, "Play Response Replay"]].map(async ([id, kind, n, call]) => {
      const show = await open({ to: at(id), reducedMotion: "reduce" }), steps = show.locator("#steps .beats button"), bad = [], seen = new Set();
      await show.waitForSelector("#replay.drawn"); await second(show); await show.waitForTimeout(600);
      check(`${id}: with reduced motion the replay waits for the visitor`, (await show.textContent("#play")).trim() === call && !await show.$("#steps [aria-pressed=true]"));
      const texts = await show.$$eval("#steps .beats li", all => all.map(li => [li.querySelector("h3").textContent, li.querySelector("p").textContent].join()).join("|")), source = fs.readFileSync(path.join(root, at(id), "index.html"), "utf8");
      for (let i = 0; i < n; i++) {
        await steps.nth(i).focus(); await show.keyboard.press("Enter"); await show.waitForTimeout(200);
        seen.add(await show.$eval("#events", c => c.toDataURL()));
        if (!await show.evaluate(i => [...document.querySelectorAll("#steps .beats li")].every((li, n) => li.matches(".on") === (n === i) && li.querySelector("button").getAttribute("aria-pressed") === String(n === i) && li.querySelector("p").checkVisibility()), i)) bad.push(i);
      }
      check(`${id}: its ${n} stages show ${n} different pictures, and every text stays in view`, await steps.count() === n && seen.size === n && !bad.length && texts.split("|").every(x => { const [h, ...p] = x.split(","); return source.includes(`<h3>${h}</h3><p>${p.join(",")}</p>`); }), bad.join() + " " + seen.size);
      if (kind === "wire") await show.click("#play"); /* this film ends with all four stages in one picture */
      check(`${id}: the replay ends`, (await show.textContent("#play")).trim() === "Play Again");
      /* In the last picture no name covers another, and none leaves the picture */
      const hit = await show.evaluate(async kind => {
        const m = await import(`/js/${kind}.js`), bad = [], names = kind === "wire" ? [["Name resolution query", "LLMNR, UDP 5355"], ["Poisoned response", "Rogue host"], ["NTLM authentication", "SMB, TCP 445"], ["Credential exposure", "NTLM response captured"]] : [["Security alerts", "Elastic SIEM"], ["Root cause and scope", "Correlated alerts"], ["Containment", "Threat contained"], ["Verification", "Remediation verified"], ["Technical report", "Findings and residual risk"], ["Executive summary", "Incident and response"]];
        for (const [wide, high] of [[320, 330], [360, 380], [390, 420], [480, 420], [600, 480], [699, 520], [700, 520], [760, 640], [820, 700], [844, 380], [1024, 360], [1240, 460], [1366, 480], [1440, 620], [1920, 780], [2560, 1080]]) {
          const c = document.createElement("canvas"); c.style.cssText = `position:absolute;left:0;top:0;width:${wide}px;height:${high}px`; document.body.append(c);
          const all = (m.createWire ?? m.createMail)(c, names).labels(); c.remove();
          const shown = all.filter(Boolean);
          if (!shown.length || shown.some((a, i) => a.left < 0 || a.left + a.wide > wide || a.top < 0 || shown.slice(i + 1).some(b => a.left < b.left + b.wide && b.left < a.left + a.wide && a.top < b.top + b.tall && b.top < a.top + a.tall))) bad.push(wide + "x" + high);
        }
        return bad.join();
      }, kind);
      check(`${id}: the names in the film never cover each other`, hit === "", hit);
      await show.context().close();
      const self = await open({ to: at(id) }); await self.waitForTimeout(1500); const early = (await self.textContent("#play")).trim(); await second(self); await self.waitForFunction(() => document.querySelector("#play").textContent.trim() === "Pause" && document.querySelector("#steps .on"), null, { timeout: 9000 }).catch(() => {});
      const word = async () => (await self.textContent("#play")).trim(), ran = await word(), done = () => self.$eval("#steps .on button", b => +b.style.getPropertyValue("--done"));
      await self.waitForTimeout(300); await self.click("#play"); await self.waitForTimeout(100); const held = await done(); await self.waitForTimeout(400);
      check(`${id}: it starts by itself in view, and Pause holds it`, early === call && ran === "Pause" && await word() === "Play" && held > 0 && held === await done(), [ran, held].join());
      await self.context().close();
    }));
    /* The steps of a case: a click on a heading changes the picture, and so does scrolling */
    for (const id of ["defender", "forensics"]) {
      const tour = await open({ to: at(id) }), steps = tour.locator("#steps .beats button"), bad = [];
      await tour.waitForSelector("#steps .beats button");
      const n = await steps.count(), now = () => tour.evaluate(() => [document.querySelector("#main .stage").dataset.on, [...document.querySelectorAll("#steps .beats li")].findIndex(x => x.matches(".on")), [...document.querySelectorAll("#steps .beats p")].every(p => p.checkVisibility({ visibilityProperty: true }) && p.getBoundingClientRect().height > 10)].join());
      for (let i = n - 1; i >= 0; i--) {
        await steps.nth(i).focus(); await tour.keyboard.press("Enter");
        if (!await until(tour, i => document.querySelector("#main .stage").dataset.on === "" + i, i, 3000)) bad.push(i);
        await tour.waitForTimeout(500);
        if (await now() !== `${i},${i},true`) bad.push(i + ":" + await now());
      }
      check(`the ${n} steps of ${id} change its picture, and every text stays open`, n === { defender: 4, forensics: 5 }[id] && !bad.length && await tour.$eval("#main .shot img", async i => { await i.decode(); return i.naturalWidth > 1000; }), bad.join(" "));
      const seen = new Set(), inView = [];
      await jump(tour, ".tour", 620); await tour.mouse.move(400, 500);
      for (let y = 0; y < 26; y++) { await tour.mouse.wheel(0, 60); await tour.waitForTimeout(70); const [on] = (await now()).split(","); seen.add(on); inView.push(await tour.evaluate(on => { const p = document.querySelector("#main .shot").getBoundingClientRect(), l = document.querySelectorAll("#steps .beats li")[on].getBoundingClientRect(); return p.bottom > innerHeight * .5 && l.bottom > 60 && l.top < innerHeight; }, on)); }
      check(`scrolling through ${id} shows its steps in order next to the picture`, [...seen].join() === [...Array(n).keys()].join() && inView.slice(0, 12).every(Boolean), [...seen].join() + " " + inView.join());
      await tour.context().close();
    }
    /* The fingerprint is a real SHA-256, checked here against the one Node works out */
    const bits = () => page.$$eval(".bits i", b => b.map(x => x.className).join()), input = page.locator("#seal input"), text = await input.inputValue();
    const real = t => [...require("crypto").createHash("sha256").update(t).digest()].flatMap(b => [...b.toString(2).padStart(8, "0")]);
    check("the fingerprint is the real SHA-256 of the sample event", await bits() === real(text).map(b => b === "1" ? "one" : "").join());
    await input.fill(text + "!"); await page.waitForTimeout(150);
    const a = real(text), b = real(text + "!"), changed = a.filter((x, i) => x !== b[i]).length;
    check("changing the event is caught, with the right number of changed bits", (await page.textContent("#seal .verdict")).includes(`${changed} of 256`) && await page.$$eval(".bits .new", x => x.length) === changed, changed + " bits");
    await page.click("#seal button"); await page.waitForTimeout(150);
    check("the sample event can be restored", await input.inputValue() === text && (await page.textContent("#seal [role=status]")).includes("verified") && await page.isHidden("#seal button"));
    await page.context().close();
  }

  /* The projects on the homepage: one after another in the whole window, a row to swipe through on phones, and the small cards on the project pages */
  async function gallery() {
    const page = await open();
    const list = await page.$$eval("#gallery > li", c => c.map(x => ({ id: x.id, url: x.querySelector("a").getAttribute("href"), parts: [".big img", "h3", ".tag b", ".blurb", ".tech"].every(s => x.querySelector(s)), name: x.querySelector("a").textContent === "View Project: " + x.querySelector("h3").textContent, links: x.querySelectorAll("a, button").length, tag: x.querySelector(".tag").textContent, words: x.querySelector(".about").textContent })));
    check("eight projects, each with a picture, title, type, description, technologies and one View Project link", list.map(c => [c.id, c.url].join()).join("|") === pages.map(p => [p[0], at(p[0])].join()).join("|") && list.every(c => c.parts && c.name && c.links === 1), JSON.stringify(list.filter(c => !c.parts || !c.name)));
    const fields = { "command-center": "Software Development · Operations Monitoring", network: "Network Security Engineering · Architecture Design", governance: "Governance, Risk & Compliance · Security Program Design", defender: "Incident Response · Endpoint & Identity Security", cloudtrail: "Cloud Security · SIEM Investigation", llmnr: "Network Forensics · Packet Analysis", phishing: "Security Operations · Incident Response", forensics: "Digital Forensics · Evidence Analysis" };
    check("each project names its technical field, and none carries a disclaimer", list.every(c => c.tag === fields[c.id] && !/simulat|fiction|hypothetic|illustrative|academic|capstone|case study|guided|\blab\b/i.test(c.words)), list.map(c => c.tag).join(" | "));
    check("the two designs say that they are designs", list.filter(c => pages.find(p => p[0] === c.id)[2] === "design").every(c => /^Designed an? /.test(c.words.trim().split("\n").map(l => l.trim())[2])));
    /* What kind of project it is stands on its own page */
    const types = { "command-center": "Independent project", network: "Simulated case study", governance: "Simulated case study", defender: "Guided simulations, SysDesks", cloudtrail: "Hands-on lab, CyberDefenders", llmnr: "Hands-on lab, CyberDefenders", phishing: "Academic project, WGU capstone", forensics: "Academic project" }, said = {};
    for (const [id] of pages) { const h = fs.readFileSync(path.join(root, at(id), "index.html"), "utf8"); said[id] = h.match(/<dt>Type<\/dt>\s*<dd>([^<]+)/)?.[1]; }
    check("every project page says what kind of project it is", pages.every(([id]) => said[id] === types[id]), JSON.stringify(said));
    /* The row of small pictures */
    await page.waitForSelector("#strip:not([hidden])");
    check("the row below the projects has a named button for each", await page.$$eval("#strip button", b => b.map(x => x.textContent).join()) === "Command Center,Network,Governance,Defender,CloudTrail,Wireshark,Phishing,Forensics" && await page.getAttribute("#strip", "role") === "group" && !!await page.getAttribute("#strip", "aria-label"));
    const now = () => page.$$eval("#gallery .now", l => l.map(x => x.id).join()), full = [];
    for (const [i, [id]] of pages.entries()) {
      await page.click(`#strip button:nth-child(${i + 1})`); await page.waitForTimeout(60);
      full.push(await now() === id && await page.evaluate(async id => {
        const li = document.getElementById(id), img = li.querySelector(".big img"), a = li.querySelector("a"), r = img.getBoundingClientRect(); await img.decode();
        const mine = [[.02, .12], [.5, .2], [.98, .5], [.7, .7], [.04, .5]].every(([x, y]) => document.elementFromPoint(innerWidth * x, innerHeight * y) === a), others = [...document.querySelectorAll("#gallery > li")].filter(x => x !== li).every(x => getComputedStyle(x.querySelector(".btn"), "::after").pointerEvents === "none");
        return r.left < 1 && r.top < 1 && r.right > innerWidth - 1 && r.bottom > innerHeight - 1 && img.naturalWidth === 2400 && mine && others;
      }, id));
    }
    check("each button shows its project, with a picture that fills the window and can be clicked anywhere", full.every(Boolean), full.join());
    /* Scrolling goes through all of them, forward and back */
    const walk = async down => { const got = []; for (let k = 0; k <= 32; k++) { await page.evaluate(k => { const s = document.getElementById("projects"); scrollTo({ top: s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * k / 32, behavior: "instant" }); }, down ? k : 32 - k); await page.waitForTimeout(45); const id = await now(); if (got.at(-1) !== id) got.push(id); } return got.join(); };
    const ids = pages.map(p => p[0]), there = await walk(true), back = await walk(false);
    check("scrolling goes through the projects in order, and back again", there === ids.join() && back === [...ids].reverse().join(), there + " / " + back);
    /* The keyboard */
    await page.focus("#governance a"); await page.waitForTimeout(80); const one = await now(); await page.keyboard.press("Tab"); await page.waitForTimeout(80); const two = await now();
    check("the Tab key goes from project to project, and each one shows", one === "governance" && two === "defender", one + " " + two);
    /* To a project and back */
    await page.click("#strip button:nth-child(6)"); await page.waitForTimeout(200); await page.focus("#llmnr a"); await page.keyboard.press("Enter"); await page.waitForURL(url + at("llmnr"));
    check("a project opens its page from the keyboard", await page.textContent("h1") === "Network Traffic Analysis with Wireshark");
    await page.goBack(); check("the back button returns to the same project", await until(page, () => document.querySelector("#gallery .now")?.id === "llmnr" && Math.abs(document.querySelector(".pin").getBoundingClientRect().top) < 2), await now());
    await page.goForward(); check("and forward goes to the project again", page.url() === url + at("llmnr"));
    /* The small cards at the end of a project page play their scenes */
    const cards = page.locator(".related .card"), acts = []; await cards.first().scrollIntoViewIfNeeded(); await page.mouse.move(5, 300);
    for (const n of [0, 1]) {
      await cards.nth(n).hover(); const on = await until(page, n => document.querySelectorAll(".card.run").length === 1 && [...document.querySelectorAll(".related .card")][n].querySelector(".run .pic.live"), n, 6000); await page.waitForTimeout(600);
      const frame = () => cards.nth(n).locator(".act").evaluate(c => c.toDataURL()), a = await frame(); await page.waitForTimeout(450); acts.push(on && a !== await frame());
    }
    check("pointing at a related project plays its scene, one at a time", acts.every(Boolean), acts.join());
    await page.context().close();
    /* The replays play over their pictures, and Pause motion stops them */
    const live = await open(), frame = () => live.$eval("#cloudtrail .act", c => c.toDataURL()); await live.waitForSelector("#strip:not([hidden])"); await live.click("#strip button:nth-child(5)").catch(() => {});
    const plays = await until(live, () => document.querySelector("#cloudtrail .act.on")); await live.waitForTimeout(700); const f1 = await frame(); await live.waitForTimeout(400); const moves = f1 !== await frame();
    await live.evaluate(() => document.getElementById("hold").click()); await live.waitForTimeout(200); const f2 = await frame(); await live.waitForTimeout(400);
    check("the CloudTrail replay plays over its picture and stops with Pause motion", plays && moves && f2 === await frame(), [plays, moves].join());
    await live.click("#strip button:nth-child(1)"); await live.waitForTimeout(200); check("the buttons work while motion is paused, and only one replay is ever on", await live.evaluate(() => document.querySelector("#gallery .now").id === "command-center" && !document.querySelector(".act.on")));
    await live.context().close();
    const calmPage = await open({ reducedMotion: "reduce" }); await calmPage.waitForSelector("#strip:not([hidden])"); await calmPage.click("#strip button:nth-child(7)"); await calmPage.waitForTimeout(1800);
    check("with reduced motion a project shows at once and its picture stands still", await calmPage.evaluate(() => document.querySelector("#gallery .now").id === "phishing" && getComputedStyle(document.querySelector("#phishing .about")).opacity === "1" && document.getAnimations().length === 0 && !document.querySelector("#gallery canvas, #tour.on")));
    await calmPage.context().close();
    /* A phone */
    const phone = await open({ ...devices["iPhone 13"], defaultBrowserType: undefined }); await phone.waitForSelector("#strip:not([hidden])"); await phone.evaluate(() => document.getElementById("projects").scrollIntoView({ behavior: "instant" }));
    const row = await phone.evaluate(() => { const l = document.getElementById("gallery"), s = document.getElementById("projects"); return { screens: s.offsetHeight / innerHeight, snap: getComputedStyle(l).scrollSnapType, peek: l.children[1].getBoundingClientRect().left < innerWidth - 12, src: l.querySelector("img").currentSrc.split("/").pop() }; });
    check("on a phone the projects take about one screen, and the next one peeks in from the side", row.screens < 1.25 && row.snap === "x mandatory" && row.peek && row.src === "poster-tall.webp", JSON.stringify(row));
    await phone.evaluate(() => { const l = document.getElementById("gallery"); l.scrollTo({ left: l.children[2].offsetLeft - l.children[0].offsetLeft, behavior: "instant" }); });
    const swiped = await until(phone, () => document.querySelector("#gallery .now").id === "governance" && document.querySelector("#strip [aria-current]").textContent === "Governance"); await phone.tap("#strip button:nth-child(8)");
    check("a swipe moves the dots, and a dot moves the row", swiped && await until(phone, () => document.querySelector("#gallery .now").id === "forensics" && document.querySelector("#forensics a").getBoundingClientRect().left > 0));
    await phone.tap("#forensics a"); await phone.waitForURL(url + at("forensics")); check("a tap opens the project", true);
    await phone.goBack(); check("and the back button returns to it in the row", await until(phone, () => document.querySelector("#gallery .now")?.id === "forensics" && Math.abs(document.querySelector("#forensics").getBoundingClientRect().right - innerWidth) < 60), await phone.evaluate(() => document.querySelector("#gallery .now")?.id));
    await phone.context().close();
  }

  /* Every address: opened directly, refreshed, without its slash, and from an old link */
  async function routes() {
    const page = await open(), names = new Set(), abouts = new Set();
    for (const [id, slug] of pages) {
      const first = await page.goto(url + at(id)), again = await page.reload();
      const m = await page.evaluate(() => { const get = s => document.querySelector(s)?.getAttribute("content") || "", tell = n => get(`meta[property="og:${n}"]`); return { title: document.title, h1: [...document.querySelectorAll("h1")].map(h => h.textContent), about: get('meta[name="description"]'), og: [tell("title"), tell("description"), tell("url"), tell("image"), tell("image:alt"), tell("type")], canon: document.querySelector("link[rel=canonical]").href, card: get('meta[name="twitter:card"]'), id: document.querySelector("main").dataset.project, data: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent) }; });
      names.add(m.title); abouts.add(m.about);
      const live = "https://eduardoacabanillas.github.io/" + at(id), picture = fs.readFileSync(path.join(root, at(id), "share.jpg"));
      const size = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); return i.naturalWidth + "x" + i.naturalHeight; }, "share.jpg");
      check(`${at(id)} opens directly and after a refresh`, first.status() === 200 && again.status() === 200 && m.id === id && m.h1.length === 1);
      check(`${slug} has its own title, description and sharing picture`, m.title.endsWith(" | Eduardo Cabanillas") && m.h1[0].endsWith(m.title.split(" | ")[0]) && m.title.length <= 70 && m.about.length >= 70 && m.about.length <= 160 && m.og[0] === m.h1[0] && m.og[1] === m.about && m.og[2] === live && m.canon === live && m.og[3].startsWith(live + "share.jpg?v=") && m.og[4].startsWith(m.h1[0].replace("&", "and")) && m.og[5] === "article" && m.card === "summary_large_image" && size === "1200x630" && picture.length < 300000 && m.data["@graph"][0].url === live && m.data["@graph"][1].itemListElement.length === 2, JSON.stringify([m.title.length, m.about.length, size, picture.length]));
      check(`${slug}: headings in order, no repeated ids, no dead links`, await page.evaluate(() => { const h = [...document.querySelectorAll("h1, h2, h3, h4, h5")].map(e => +e.tagName[1]), i = [...document.querySelectorAll("[id]")].map(e => e.id); return h.every((x, i) => !i || x <= h[i - 1] + 1) && i.length === new Set(i).size && [...document.querySelectorAll('a[href^="#"]')].every(a => document.getElementById(a.hash.slice(1))); }));
      check(`${slug}: outside links open in a new tab and say so`, await page.$$eval('main a[href^="http"], #view-full', a => a.every(x => x.target === "_blank" && x.rel.includes("noopener") && x.getAttribute("aria-describedby") === "new-tab")));
      const bare = await page.goto(url + at(id).slice(0, -1)); check(`${slug} also opens without the slash at the end`, bare.status() === 200 && page.url() === url + at(id));
    }
    check("eight different titles and descriptions", names.size === 8 && abouts.size === 8);
    /* Links from before version 8.0 */
    for (const [id] of pages) { await page.goto("about:blank"); await page.goto(url + "#" + id).catch(() => {}); await page.waitForURL(url + at(id), { timeout: 5000 }).catch(() => {}); if (page.url() !== url + at(id)) check(`the old link #${id} leads to the project page`, false, page.url()); }
    check("the old links to each project lead to its page", page.url() === url + at("forensics"));
    await page.goto(url + "projects/"); await page.waitForURL(url + "#projects"); check("/projects/ leads to the gallery", true);
    /* Every link between the pages leads somewhere */
    const seen = new Set(), dead = [];
    for (const to of ["", "404.html", "resume/", ...pages.map(p => at(p[0]))]) { const html = fs.readFileSync(path.join(root, to.endsWith("html") ? to : to + "index.html"), "utf8"); for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) { if (/^(https?:|mailto:|data:|#)/.test(m[1])) continue; const u = new URL(m[1], url + to); seen.add(u.pathname); const file = path.join(root, u.pathname.replace(/\/$/, "/index.html")); if (!fs.existsSync(file) || u.hash && !fs.readFileSync(file, "utf8").includes(`id="${u.hash.slice(1)}"`)) dead.push(to + " > " + m[1]); } }
    check(`all ${seen.size} addresses used inside the site exist`, !dead.length, dead.join(" | "));
    const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8"), robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
    check("the sitemap lists the homepage, the eight projects and the resume, and robots.txt points to it", [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].replace("https://eduardoacabanillas.github.io/", "")).join() === ["", ...pages.map(p => at(p[0])), "resume/"].join() && /Allow: \//.test(robots) && robots.includes("https://eduardoacabanillas.github.io/sitemap.xml"));
    check("the shared parts of every page are up to date", require("child_process").spawnSync("node", [path.join(root, "tools/pages.js"), "--check"]).status === 0);
    await page.context().close();
    /* An address that doesn't exist, two folders down. The 404 is expected, so this page is not watched for errors. */
    const lost = await (await browser.newContext()).newPage(), answer = await lost.goto(url + "projects/no-such-project/");
    await lost.waitForSelector("#open-term:not([hidden])").catch(() => {});
    check("an unknown address says so and links to the projects", answer.status() === 404 && await lost.textContent("h1") === "Page Not Found" && await lost.getAttribute("main .btn.main", "href") === "/#projects" && await lost.evaluate(() => getComputedStyle(document.documentElement).backgroundColor === "rgb(7, 11, 20)"));
    await lost.context().route("https://**", r => r.abort()); await lost.click("#open-term"); const said = [];
    for (const c of ["contact", "github"]) { await lost.fill("#drawer .entry input", c); await lost.keyboard.press("Enter"); await lost.waitForTimeout(500); said.push(await lost.textContent("#drawer .out > :last-child")); }
    check("the terminal also answers on that page", said[0].includes("View on the homepage") && said[1].includes("Opening github.com/eduardoacabanillas"), said.join(" | ").slice(0, 200));
    await lost.context().close();
  }

  /* The way around: header, back to projects, previous and next, related, contact */
  async function around() {
    const page = await open({ to: at("command-center") }), order = [];
    for (let i = 0; i < 8; i++) {
      const id = await page.getAttribute("main", "data-project"); order.push(id);
      const p = pages.findIndex(p => p[0] === id), [prev, next] = await page.$$eval(".turn a", a => a.map(x => x.href)), related = await page.$$eval(".related .card a", a => a.map(x => x.href));
      if (prev !== url + at(pages.at(p - 1)[0]) || next !== url + at(pages[(p + 1) % 8][0]) || related.length !== 2 || related.includes(page.url()) || new Set(related).size !== 2) check(`previous, next and related projects of ${id}`, false, [prev, next, ...related].join(" "));
      await page.click(".turn a[rel=next]"); await page.waitForURL(next);
    }
    check("other websites are not told where a visitor comes from", await page.getAttribute("meta[name=referrer]", "content") === "same-origin");
    check("Next goes through all eight projects and around, with two related projects on each page", order.join() === pages.map(p => p[0]).join() && page.url() === url + at("command-center"), order.join());
    await page.goBack(); check("the back button returns to the project before", page.url() === url + at("forensics"));
    await page.click(".turn a[rel=prev]"); await page.waitForURL(url + at("phishing"));
    await jump(page, ".related .card", 120); await page.waitForTimeout(600); const spot = await page.locator(".related .card .pic").first().boundingBox(); await page.mouse.click(spot.x + 40, spot.y + 60); await page.waitForURL(url + at("defender"));
    check("a related project opens from its card", true);
    await page.click("a.back"); await page.waitForURL(url + "#projects");
    check("Back to Projects leads to the project the visitor comes from", await until(page, () => { const t = document.querySelector("#projects h2").getBoundingClientRect().top; return t > 0 && t < innerHeight * .5 && document.querySelector("#gallery .now")?.id === "defender"; }));
    const bad = [];
    for (const [id] of pages) {
      await page.goto(url + at(id));
      const h = await page.evaluate(() => ({ nav: [...document.querySelectorAll("#nav a")].map(a => a.textContent + " " + a.href.replace(location.origin + "/", "")).join(), on: [...document.querySelectorAll("#nav [aria-current]")].map(a => a.textContent).join(), brand: document.querySelector(".brand").href, cv: [...document.querySelectorAll(".bar .btn.main, a[download]")].map(a => a.pathname).join(), out: [...document.querySelectorAll("#contact .actions a[target]")].map(a => a.href).join(), mail: document.querySelector("#contact .mail").href }));
      if (h.nav !== `Home ,About Me #about,Projects #projects,Skills #skills,Experience #experience,Certifications #certifications,Education #education,Contact ${at(id)}#contact` || h.on !== "Projects" || h.brand !== url || h.cv !== "/resume/,/Eduardo-Cabanillas-Resume.pdf" || h.out !== "https://www.linkedin.com/in/eduardo-cabanillas-825236292/,https://github.com/eduardoacabanillas" || h.mail !== "mailto:eduardocabanillas0@icloud.com") bad.push(id + JSON.stringify(h));
    }
    check("every page has the same header, resume, LinkedIn, GitHub and email links", !bad.length, bad[0]);
    await page.click(".bar .btn.main"); await page.waitForURL(url + "resume/"); check("the resume opens from a project page", await page.textContent("h1") === "Resume"); await page.goBack(); await page.waitForURL(url + at("forensics"));
    await page.click('#nav a[href="#contact"]'); check("Contact is on the project page itself", await until(page, () => { const t = document.querySelector("#contact h2").getBoundingClientRect().top; return t > 0 && t < innerHeight * .8; }));
    await page.click('#nav a:nth-child(5)'); await page.waitForURL(url + "#experience");
    check("a menu link on a project page leads to that part of the homepage", await until(page, () => { const t = document.querySelector("#experience h2").getBoundingClientRect().top; return t > 0 && t < innerHeight * .5; }));
    for (const [n, id] of [[2, "about"], [4, "skills"], [6, "certifications"]]) {
      await page.goto(url + at("cloudtrail")); await page.click(`#nav a:nth-child(${n})`); await page.waitForURL(url + "#" + id); await page.waitForSelector("#skillbox.ready", { state: "attached" }); await page.waitForTimeout(1200);
      const [off, top] = await page.evaluate(id => { const e = document.getElementById(id), was = e.getBoundingClientRect().top; e.scrollIntoView({ behavior: "instant" }); return [Math.abs(was - e.getBoundingClientRect().top), e.querySelector("h2").getBoundingClientRect().top]; }, id);
      check(`the menu link to ${id} stops at its heading, also while the page is still loading`, off < 3 && top > 60, [off, top].join());
    }
    /* The project links on the homepage */
    const links = await page.$$eval('#overview a, #skill-list p a, #education a, .intro a', a => a.map(x => x.getAttribute("href"))), known = pages.map(p => at(p[0]));
    check("the overview, the skills list and the capstone link lead to project pages", links.filter(l => l.startsWith("projects/")).every(l => known.includes(l)) && ["command-center", "defender", "cloudtrail", "llmnr", "phishing", "forensics"].every(id => links.includes(at(id))) && await page.$$eval('#education a[href="projects/phishing-incident-response/"]', a => a.length) === 1 && !links.some(l => l.startsWith("#") && pages.some(p => "#" + p[0] === l)), links.join());
    await page.click('.feats a[href="projects/aws-cloudtrail/"]'); await page.waitForURL(url + at("cloudtrail")); check("a number in the overview opens its project", true);
    /* The list of parts on the long pages */
    for (const id of ["command-center", "network", "governance"]) {
      await page.goto(url + at(id)); await page.waitForTimeout(500); const wrong = [];
      for (const a of await page.$$(".contents a")) { await a.click(); const hash = await a.evaluate(a => a.hash); if (!await until(page, hash => { const t = document.querySelector(hash).getBoundingClientRect().top, on = document.querySelector(".contents [aria-current]"); return t > 0 && t < innerHeight * .4 && on?.hash === hash; }, hash, 4000)) wrong.push(hash); }
      check(`the list of parts on ${id} goes to each part and marks it`, !wrong.length, wrong.join());
    }
    await page.context().close();
  }

  async function terminal() {
    const page = await open(), box = "#drawer .entry input", last = () => page.$eval("#drawer .out", o => (o.lastElementChild?.textContent || "").replace(/\s+/g, " "));
    const type = async text => { await page.fill(box, ""); await page.type(box, text); await page.keyboard.press("Enter"); return last(); };
    await page.click("#open-term"); await page.waitForSelector("#drawer:not([hidden])");
    check("the terminal opens ready to type", await page.evaluate(() => document.activeElement.closest("#drawer") && document.activeElement.tagName === "INPUT"));
    const names = ["help", "whoami", "about", "skills", "projects", "open", "experience", "education", "certs", "resume", "contact", "github", "linkedin", "clear"];
    const help = await type("help");
    check("help lists every command", names.slice(1).every(n => help.includes(n)));
    for (const [command, ...words] of [["whoami", "Eduardo Cabanillas", "Cybersecurity Graduate Seeking IT Support & SOC Roles"], ["about", "I’m Eduardo, based in Southern California.", "Amazon Air", "to develop my technical abilities."], ["skills", "Networking", "Cloud", "Identity and access"], ["skills networking", "Wireshark", "Nmap"], ["skills splunk", "Security operations"], ["projects", "Sortation Operations Command Center", "Digital Forensics"], ["experience", "Point of Contact", "Sep 2025", "Amazon Air", "100+ aircraft departures"], ["education", "Western Governors University", "Bachelor of Science", "November 24, 2026", "NSA Validated PoS and NSA CAE", "Python for IT Automation", "Introduction to AI and Security", "Governance, Risk & Compliance", "Data Analytics - Applications", "Starts January 2027"], ["certs", "CompTIA Security+", "ITIL 4 Foundation", "PeopleCert", "Verify"], ["contact", "eduardocabanillas0@icloud.com", "linkedin.com"]]) {
      const answer = await type(command);
      check(`command "${command}"`, words.every(w => answer.includes(w)), words.every(w => answer.includes(w)) ? "" : answer.slice(0, 200));
    }
    check('"projects" links to all eight pages', (await type("projects"), await page.$$eval("#drawer .out > :last-child a[href]", a => a.map(x => x.href).join())) === pages.map(p => url + at(p[0])).join());
    for (const [i, [id]] of pages.entries()) {
      const answer = await type("projects " + (i + 1)), link = await page.$eval("#drawer .out > :last-child a", a => a.href + " " + a.textContent);
      check(`"projects ${i + 1}" describes the project and links to its page`, answer.length > 120 && /Technologies/.test(answer) && link === `${url}${at(id)} View Project`, answer.slice(0, 160));
    }
    await page.fill(box, ""); await page.type(box, "open aws"); await page.keyboard.press("Tab");
    check("Tab completes a project", await page.inputValue(box) === "open aws-cloudtrail");
    check("a project that doesn't exist gets a clear answer", (await type("open unicorn")).includes('No project matches "unicorn"') && page.url().split("#")[0] === url);
    /* Outside sites are not opened for real, only the request to open them is checked */
    await page.evaluate(() => { window.went = []; addEventListener("click", e => { const a = e.target.closest?.("a[target]"); if (a) { e.preventDefault(); went.push(a.href); } }, true); });
    await type("github"); await type("linkedin");
    const went = await page.evaluate(() => went);
    check('commands "github" and "linkedin" open the right pages', went.length === 2 && went[0] === "https://github.com/eduardoacabanillas" && went[1].startsWith("https://www.linkedin.com/in/eduardo-cabanillas"), went.join());
    check("a typo gets a suggestion", (await type("projcts")).includes("Did you mean projects"));
    check("unknown commands are refused, and nothing typed is run or treated as HTML", (await type("rm -rf / <img src=x>")).includes("command not found") && (await type("constructor")).includes("command not found") && await page.$$eval("#drawer .out img", i => i.length) === 0);
    await type("whoami"); await type("certs");
    await page.keyboard.press("ArrowUp"); const one = await page.inputValue(box);
    await page.keyboard.press("ArrowUp"); const two = await page.inputValue(box);
    await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown");
    check("up and down arrows go through earlier commands", one === "certs" && two === "whoami" && await page.inputValue(box) === "");
    await page.type(box, "exp"); await page.keyboard.press("Tab");
    check("Tab completes a command", await page.inputValue(box) === "experience");
    await page.fill(box, ""); await page.type(box, "skills cl"); await page.keyboard.press("Tab");
    check("Tab completes a skill area", await page.inputValue(box) === "skills cloud");
    await page.fill(box, ""); await page.type(box, "c"); await page.keyboard.press("Tab");
    check("Tab lists the choices when there are several", ["certs", "contact", "clear"].every((n, i, all) => true) && (await last()).includes("certs contact clear"));
    await page.fill(box, ""); await page.keyboard.press("Tab");
    check("Tab leaves an empty prompt, so nobody gets stuck", await page.evaluate(() => document.activeElement.tagName !== "INPUT"));
    await page.click('#drawer .tips [data-run="skills"]');
    check("a suggested command runs with a click", (await last()).includes("Networking"));
    await type("clear");
    check('command "clear"', await page.$eval("#drawer .out", o => !o.children.length));
    await page.keyboard.press("Escape");
    check("Escape closes the terminal and goes back to the button", await page.isHidden("#drawer") && await page.evaluate(() => document.activeElement.id === "open-term"));
    await page.keyboard.press("Control+Backquote");
    check("Ctrl + ` opens it again", await page.isVisible("#drawer"));
    await type("exit");
    check('"exit" closes it', await page.isHidden("#drawer"));
    check("the terminal in the overview starts with the command list, and that stays out of the history", (await page.textContent("#term-here .out")).includes("View resume") && await page.evaluate(() => document.activeElement.closest("#term-here") === null));
    await page.locator("#term-here input").fill("education"); await page.keyboard.press("Enter");
    check("the terminal in the overview answers in place", (await page.textContent("#term-here .out")).includes("Master of Science"));
    for (const [command, id] of [["open 1", "command-center"], ["open forensics", "forensics"], ["cd phishing-incident-response", "phishing"], ["open 5", "cloudtrail"]]) {
      await page.goto(url + at("network")); await page.click("#open-term"); await page.waitForSelector("#drawer:not([hidden])"); await type(command);
      await page.waitForURL(url + at(id), { timeout: 4000 }).catch(() => {}); check(`"${command}" opens the project page`, page.url() === url + at(id), page.url());
    }
    /* On a project page the answers come from the homepage */
    await page.click("#open-term"); await page.waitForSelector("#drawer:not([hidden])");
    for (const [command, ...words] of [["whoami", "Eduardo Cabanillas"], ["about", "I’m Eduardo, based in Southern California.", "Amazon Air", "to develop my technical abilities."], ["skills networking", "Wireshark"], ["projects", "Sortation Operations Command Center", "Windows Digital Forensics"], ["projects 6", "Wireshark", "LLMNR"], ["experience", "Point of Contact"], ["education", "Western Governors University"], ["certs", "PenTest+"], ["contact", "eduardocabanillas0@icloud.com"]]) {
      const answer = await type(command); check(`command "${command}" on a project page`, words.every(w => answer.includes(w)), answer.slice(0, 120));
    }
    await type("experience"); check("a part of the homepage gets a link to it", await page.$eval("#drawer .out > :last-child p:last-child a", a => a.href + " " + a.textContent) === url + "#experience View on the homepage");
    await type("certs"); check("links in the answers lead to the right place", await page.$$eval("#drawer .out > :last-child a[target]", a => a.length === 7 && a.every(x => x.href.startsWith("https://cp.certmetrics.com/"))));
    await type("contact"); check('"contact" scrolls to the contact section of the same page', await until(page, () => document.querySelector("#contact h2").getBoundingClientRect().top < innerHeight));
    await page.context().close();
  }

  /* The four numbers in the overview, and the space between the parts of the terminal */
  async function overview() {
    const page = await open();
    const cards = await page.$$eval(".feats a", all => all.map(a => [a.querySelector("b").textContent, a.querySelector("span").textContent, a.querySelector("small").textContent, a.getAttribute("href")].join(" | ")));
    const wanted = ["183 | passing automated tests | Sortation Operations Command Center | projects/sortation-command-center/", "9 | professional certifications | CompTIA, LPI, and PeopleCert | #certifications", "4,032 | CloudTrail events analyzed | AWS security investigation | projects/aws-cloudtrail/", "100+ | aircraft departures supported | Amazon Air operations | #experience"];
    check("the overview has the four numbers", cards.join() === wanted.join(), cards.join(" / "));
    check("About Me is between the first screen and the overview, without certifications or education", await page.evaluate(() => { const me = document.querySelector("#about"); return [...document.querySelectorAll("main section[id]")].map(s => s.id).slice(0, 3).join() === "home,about,overview" && me.querySelector("h2").textContent === "About Me" && me.querySelectorAll(".bio p").length === 4 && !/certif|degree|bachelor|master|universit|WGU|famil|faith|relationship/i.test(me.textContent); }));
    const me = ["I’m Eduardo, based in Southern California. I enjoy working with technology, building projects, and experimenting with new tools in my free time.", "I learn best by doing things myself. When something interests me, I like to explore it further, even if that means spending hours troubleshooting or starting over. Many of my personal projects started because I wanted to see if I could build something useful.", "Working at Amazon Air has given me a different perspective on technology. Seeing how a single technical issue can affect an entire operation has made me more interested in troubleshooting, automation, and system reliability.", "I’m looking forward to gaining more hands-on experience in IT and cybersecurity, working alongside experienced professionals, and continuing to develop my technical abilities."];
    const photo = {}; const pic = await open();
    for (const w of [320, 390, 760, 761, 1000, 1001, 1280, 1440, 1920]) { await pic.setViewportSize({ width: w, height: 900 }); photo[w] = await pic.evaluate(async () => { const i = document.querySelector(".bio .me"); i.loading = "eager"; await i.decode(); const r = i.getBoundingClientRect(), near = [...document.querySelectorAll("#about h2, .bio p")].filter(p => { const q = document.createRange(); q.selectNodeContents(p); return [...q.getClientRects()].some(t => t.left < r.right + 14 && t.right > r.left && t.top < r.bottom + 10 && t.bottom > r.top - 10); }).length; const box = document.getElementById("about").getBoundingClientRect(); return near === 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= box.bottom && r.width >= 240 && Math.abs(r.width / r.height - i.naturalWidth / i.naturalHeight) < .01; }); }
    check("the photo in About Me keeps its shape and clear of the text at every width", Object.values(photo).every(Boolean), JSON.stringify(photo)); await pic.context().close();
    check("the photo is described, and its file holds no hidden data", /^Eduardo Cabanillas in a /.test(await page.getAttribute(".bio .me", "alt")) && !/EXIF|XMP |ICCP/.test(fs.readFileSync(path.join(root, "eduardo.webp")).toString("latin1", 0, 4000)));
    check("About Me has exactly the text it should", JSON.stringify(await page.$$eval(".bio p", p => p.map(x => x.textContent))) === JSON.stringify(me));
    const eased = await open(), shade = () => eased.$$eval(".bio p", p => p.map(x => getComputedStyle(x).color).join("|")); await eased.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await eased.waitForTimeout(1300);
    const dim = await shade(); await eased.evaluate(() => document.getElementById("overview").scrollIntoView({ behavior: "instant" })); await eased.waitForTimeout(1500); const bright = await shade(); await eased.context().close();
    const quiet = await open({ reducedMotion: "reduce" }), calm = await quiet.$$eval(".bio p", p => p.map(x => getComputedStyle(x).color).join("|")); await quiet.context().close();
    check("the paragraphs brighten as they are reached, and are bright right away with less motion", dim.split("|").slice(1).every(c => c === "rgb(130, 145, 170)") && bright === calm && !bright.includes("rgb(130, 145, 170)"), [dim, bright, calm].join(" / "));
    check("the grid of squares and the forensics count are gone from the overview", await page.evaluate(() => !document.querySelector("#overview canvas, .tally") && !/evidence|forensic/i.test(document.querySelector(".feats").textContent)) && !fs.existsSync(path.join(root, "js/marks.js")));
    check("the forensics page still has its ten pieces of evidence", fs.readFileSync(path.join(root, at("forensics"), "index.html"), "utf8").includes("10 pieces of potential forensic evidence documented"));
    /* Pointing at a number */
    await page.waitForSelector("#term-here .answer"); await jump(page, ".split");
    const look = () => page.$eval(".feats li:nth-child(3) a", a => [getComputedStyle(a.querySelector("b")).color, getComputedStyle(a, "::after").transform].join());
    const rest = await look(); await page.hover(".feats li:nth-child(3) a"); await page.waitForTimeout(1100); const lit = await look();
    check("a number lights up under the pointer, with a line below it", rest !== lit && /^rgb\(125, 211, 252\),(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(lit), lit);
    check("the numbers have no boxes and no icons", await page.$$eval(".feats a", all => all.every(a => { const s = getComputedStyle(a); return s.backgroundColor === "rgba(0, 0, 0, 0)" && s.backgroundImage === "none" && s.borderLeftWidth === "0px" && !a.querySelector("svg"); })));
    /* Every number with a click, and with the keyboard */
    for (const [i, id] of [[2, "certifications"], [4, "experience"]]) {
      await page.click(`.feats li:nth-child(${i}) a`);
      check(`number ${i} goes to ${id}`, await until(page, id => { const t = document.querySelector(`#${id} h2`).getBoundingClientRect().top; return location.hash === "#" + id && t > 0 && t < innerHeight * .75; }, id));
    }
    for (const [i, id] of [[1, "command-center"], [3, "cloudtrail"]]) {
      await page.goto(url); await page.focus(`.feats li:nth-child(${i}) a`); await page.keyboard.press("Enter"); await page.waitForURL(url + at(id));
      await page.goBack(); check(`number ${i} opens its project with the Enter key, and the back button returns`, page.url() === url, page.url());
    }
    await page.context().close();
    /* The layout at each size: the numbers beside the terminal, or above it in one or two columns */
    const place = () => {
      const box = s => document.querySelector(s).getBoundingClientRect(), a = [...document.querySelectorAll(".feats a")].map(x => x.getBoundingClientRect()), t = box("#term-here"), g = box(".split"), out = box("#term-here .out"), line = box("#term-here .line"), tips = box("#term-here .tips");
      const o = document.querySelector("#term-here .out"), last = o.querySelector(".answer").lastElementChild.getBoundingClientRect(), near = (x, y) => Math.abs(x - y) < 1.5;
      const words = [...document.querySelectorAll(".feats a")].every(c => { const r = c.getBoundingClientRect(), [b, s, w] = ["b", "span", "small"].map(k => { const t = document.createRange(); t.selectNodeContents(c.querySelector(k)); return t.getBoundingClientRect(); }); return b.right < Math.min(s.left, w.left) - 4 && b.left >= r.left - 4 && Math.max(s.right, w.right) <= r.right + 1 && s.bottom <= w.top + 6 && Math.max(b.bottom, w.bottom) <= r.bottom + 1 && b.height > 32; });
      return {
        columns: new Set(a.map(r => Math.round(r.left))).size, beside: t.left > a[1].right && near(t.top, a[0].top) && near(t.bottom, a[3].bottom), below: t.top > a[3].bottom, edges: near(a[0].left, g.left) && near(t.right, g.right), main: t.width > innerWidth * .5,
        even: innerWidth <= 600 || a.every(r => near(r.height, a[0].height)), words,
        parts: out.bottom <= line.top + 1 && line.bottom <= tips.top + 1 && near(tips.bottom, t.bottom - 1) && [...document.querySelectorAll("#term-here .tips .cmd")].every(b => { const r = b.getBoundingClientRect(); return r.top >= tips.top + 8 && r.bottom <= tips.bottom - 8 && r.right <= tips.right - 12; }),
        all: o.scrollHeight <= o.clientHeight + 1 && line.top - last.bottom >= 16, sideways: o.scrollWidth <= o.clientWidth
      };
    };
    for (const [width, columns, side] of [[1920, 1, true], [1440, 1, true], [1341, 1, true], [1280, 1, true], [1191, 1, true], [1180, 1, true], [1024, 1, true], [1001, 1, true], [1000, 2, false], [768, 2, false], [600, 1, false], [390, 1, false], [320, 1, false]]) {
      const page = await open({ viewport: { width, height: 900 }, reducedMotion: "reduce" }); await page.waitForSelector("#term-here .answer"); await page.evaluate(() => document.fonts.ready);
      const p = await page.evaluate(place);
      check(`the overview at ${width}px`, p.columns === columns && p.beside === side && p.below === !side && p.edges && (p.main || width > 1440) && p.even && p.words && p.parts && p.sideways && (p.all || width < 360), JSON.stringify(p));
      /* No answer runs out of the terminal */
      const wide = [];
      if ([1440, 1024, 390, 320].includes(width)) for (const c of ["whoami", "about", "skills", "projects", "projects 2", "experience", "education", "certs", "contact", "nonsense-command-that-is-long"]) {
        await page.fill("#term-here input", c); await page.press("#term-here input", "Enter");
        if (await page.evaluate(() => { const o = document.querySelector("#term-here .out"), r = o.getBoundingClientRect(), e = o.querySelector(".echo:nth-last-child(2)").getBoundingClientRect(); return o.scrollWidth > o.clientWidth || e.top < r.top + 8 || [...o.querySelectorAll(".answer:last-child *")].some(x => x.getBoundingClientRect().right > r.right - 10); })) wide.push(c);
      }
      if ([1440, 1024, 390, 320].includes(width)) check(`every answer fits in the terminal at ${width}px`, !wide.length, wide.join());
      await page.context().close();
    }
    /* A long command on a phone */
    const phone = await open({ ...devices["iPhone 13"], defaultBrowserType: undefined }); await phone.waitForSelector("#term-here .answer");
    await phone.locator("#term-here input").tap(); await phone.keyboard.type("open enterprise secure network architecture and more"); await phone.waitForTimeout(300);
    const end = await phone.evaluate(() => { const f = document.querySelector("#term-here .entry").getBoundingClientRect(), c = document.querySelector("#term-here .caret").getBoundingClientRect(); return [Math.round(c.left - f.left), Math.round(f.right - c.right), document.querySelector("#term-here input").scrollLeft]; });
    check("the cursor stays in view after a long command", end[0] > 0 && end[1] >= -1 && end[1] < 24 && end[2] > 0, end.join());
    await phone.context().close();
  }

  async function skills() {
    const page = await open();
    await page.waitForSelector("#skillbox.ready", { state: "attached" });
    await jump(page, ".board", 100); await page.waitForTimeout(1800);
    const areas = await page.$$eval("#skill-list > li", all => all.map(li => [li.querySelector("h3").textContent, li.querySelectorAll("ul li").length])), bad = [];
    const hub = i => page.locator(".board .hub").nth(i), rows = () => page.$$eval(".rack li", l => l.map(x => x.querySelector("b").textContent));
    for (const [i, [name, n]] of areas.entries()) {
      await hub(i).click();
      const now = await rows(), on = await page.$$eval(".hub[aria-selected=true]", b => b.map(x => x.innerText).join());
      if (now.length !== n || on !== name || await page.getAttribute("#skill-panel", "aria-labelledby") !== await hub(i).getAttribute("id")) bad.push(name + " " + now.length);
    }
    check("each of the eight areas opens all of its skills from the list", areas.length === 8 && !bad.length, bad.join());
    check("every skill has an icon and an explanation", await page.$$eval(".rack li", l => l.every(x => x.querySelector("svg").innerHTML && x.querySelector("p").textContent.length > 8)) && await page.$$eval(".hub svg", h => h.length === 8 && h.every(x => x.innerHTML)));
    await hub(0).click(); await hub(0).focus();
    await page.keyboard.press("ArrowRight"); const right = await page.evaluate(() => document.activeElement.innerText);
    await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft"); const left = await page.evaluate(() => document.activeElement.innerText);
    await page.keyboard.press("Home"); const home = await page.evaluate(() => document.activeElement.innerText);
    check("arrow keys, Home and End move between areas and open them", right === areas[1][0] && left === areas[7][0] && home === areas[0][0] && (await rows()).length === areas[0][1], [right, left, home].join());
    check("the areas are one Tab stop", await page.$$eval(".hub[tabindex='0']", b => b.length) === 1);
    await hub(4).click(); await page.waitForTimeout(700);
    const used = new Set();
    for (const i of areas.keys()) { await hub(i).click(); for (const h of await page.$$eval(".rack a", a => a.map(x => x.getAttribute("href")))) used.add(h); }
    check("the skills lead to the pages of the projects they were used in", ["command-center", "defender", "cloudtrail", "llmnr", "phishing", "forensics"].every(id => used.has(at(id))) && [...used].every(h => pages.some(p => at(p[0]) === h) || ["#experience", "#certifications"].includes(h)), [...used].join());
    await hub(4).click(); await page.waitForTimeout(700); await page.click('.rack a[href="projects/digital-forensics/"]'); await page.waitForURL(url + at("forensics"));
    check("a skill opens the project it was used in", true);
    await page.goBack(); await page.waitForSelector("#skillbox.ready"); await page.waitForTimeout(500);
    check("and the back button returns to the skills", await page.evaluate(() => { const r = document.getElementById("skills").getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }));
    await page.click("#skill-view button:nth-child(2)");
    check("the plain list replaces the map", await page.isVisible("#skill-list") && await page.isHidden(".board"));
    await page.context().close();
  }

  async function phone() {
    const page = await open({ ...devices["iPhone 13"], defaultBrowserType: undefined });
    await page.waitForSelector("#skillbox.ready", { state: "attached" }); await page.waitForTimeout(300);
    check("menu starts closed", !await page.isVisible("#nav"));
    await page.tap("#menu");
    check("menu opens", await page.isVisible("#nav") && await page.getAttribute("#menu", "aria-expanded") === "true");
    await page.keyboard.press("Escape");
    check("Escape closes the menu", !await page.isVisible("#nav") && await page.evaluate(() => document.activeElement.id === "menu"));
    for (const id of ["contact", "experience", "skills", "about"]) {
      await page.tap("#menu"); await page.tap(`#nav a[href="#${id}"]`);
      const there = await until(page, id => { const t = document.querySelector(`#${id} h2`).getBoundingClientRect().top; return t > 50 && t < innerHeight * .4; }, id);
      await page.waitForTimeout(500);
      check(`menu link ${id} lands on its heading and closes the menu`, there && !await page.isVisible("#nav") && await page.$eval(`#${id} h2`, h => h.getBoundingClientRect().top > 50 && h.getBoundingClientRect().top < innerHeight * .4));
    }
    await page.tap(".hub:nth-of-type(4)");
    check("a tap on an area opens its skills", (await page.$$eval(".rack b", b => b.map(x => x.textContent).join())).includes("Endpoint isolation"));
    const desk = await open({ to: at("phishing"), ...devices["iPhone 13"], defaultBrowserType: undefined }); await desk.waitForSelector("#replay.drawn");
    await desk.tap("#steps .beats li:nth-child(4) button"); await desk.waitForTimeout(900);
    check("on a phone a tap on a stage shows it in the replay", await desk.evaluate(() => document.querySelector("#steps .beats li:nth-child(4)").matches(".on") && document.querySelector("#events").getBoundingClientRect().height >= 340 && document.documentElement.scrollWidth <= innerWidth));
    await desk.context().close();
    await jump(page, "#projects", 90); await page.waitForTimeout(400);
    const small2 = await page.context().newPage(); await small2.goto(url + at("governance")); check("on a phone the related projects are lit without pointing at them", await small2.$$eval(".related .card svg path", p => p.length > 0 && p.every(x => getComputedStyle(x).strokeDashoffset === "0px"))); await small2.close();
    const words = await page.locator("#command-center .blurb").boundingBox(); await page.touchscreen.tap(words.x + 60, words.y + 20); await page.waitForURL(url + at("command-center"));
    check("a tap anywhere on a card opens the project", true);
    for (const [id] of pages) {
      await page.goto(url + at(id)); await page.waitForTimeout(400);
      const low = await page.$$eval("a, button, select, input", all => all.filter(x => x.offsetParent && !x.closest(".skip")).map(x => [x.textContent.trim().slice(0, 24) || x.ariaLabel, Math.round(x.getBoundingClientRect().height)]).filter(x => x[1] < 24));
      check(`tap targets on ${id} are at least 24px tall`, !low.length, JSON.stringify(low.slice(0, 5)));
    }
    await page.goto(url + at("defender")); await page.waitForSelector("#steps button"); await page.locator("#steps li").nth(2).scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    check("on a phone the picture stays above the steps", await page.evaluate(() => { const p = document.querySelector(".tour > .stage").getBoundingClientRect(), bar = document.querySelector(".bar").getBoundingClientRect(); return Math.abs(p.top - bar.bottom) < 4 && p.bottom < innerHeight * .6; }));
    await page.tap("#menu"); check("the menu opens on a project page", await page.isVisible("#nav")); await page.tap("#nav a:nth-child(4)"); await page.waitForURL(url + "#skills"); await page.waitForSelector("#skillbox.ready", { state: "attached" });
    const small = await page.$$eval("a, button, summary", all => all.filter(x => x.offsetParent && !x.closest(".skip")).map(x => [x.textContent.trim().slice(0, 24) || x.ariaLabel, Math.round(x.getBoundingClientRect().height)]).filter(x => x[1] < 24));
    check("every tap target is at least 24px tall", !small.length, JSON.stringify(small));
    await page.tap("#open-term"); await page.waitForSelector("#drawer:not([hidden])");
    check("on a phone the terminal waits for a tap before showing the keyboard", await page.evaluate(() => document.activeElement.tagName !== "INPUT"));
    await page.tap('#drawer .tips [data-run="projects"]');
    check("suggested commands work with a tap", (await page.textContent("#drawer .out")).includes("Windows Digital Forensics"));
    await page.context().close();
  }

  async function motion() {
    const dash = await open({ to: at("command-center") }); await dash.waitForSelector(".piece", { state: "attached" }); await dash.waitForTimeout(300);
    check("the dashboard floats in pieces where the page opens", await dash.evaluate(() => document.querySelectorAll(".piece").length === 7 && !document.getElementById("deck").matches(".flat")));
    await jump(dash, ".space", 80); await dash.waitForTimeout(1300);
    check("the dashboard is flat and readable once in view", await dash.$eval("#deck", d => d.matches(".flat") && getComputedStyle(d).transform === "none" && getComputedStyle(d.querySelector("img")).filter === "none"));
    await dash.context().close();
    const tour = await open({ to: at("governance") }); await tour.waitForSelector("#hold:not([hidden])"); await jump(tour, "#response"); await tour.waitForTimeout(700);
    const running = p => p.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && a.animationName).length), before = await running(tour);
    await tour.evaluate(() => document.getElementById("hold").click());
    check("Pause motion stops the moving lines on a project page", before > 0 && await running(tour) === 0 && await tour.getAttribute("#hold", "aria-pressed") === "true", before + " were moving");
    await tour.context().close();
    const trail = await open({ to: at("cloudtrail") }), picture = () => trail.$eval("#events", c => c.toDataURL()); await trail.waitForTimeout(900);
    const moving = await picture(); await trail.waitForTimeout(300); const alive = moving !== await picture();
    await trail.evaluate(() => document.getElementById("hold").click()); await trail.waitForTimeout(200);
    const a = await picture(); await trail.waitForTimeout(300); check("and the CloudTrail events", alive && a === await picture());
    await trail.click("#steps button:nth-child(4)"); await trail.waitForTimeout(200);
    check("the stages of the replay still work while paused", a !== await picture());
    await trail.context().close();
    const page = await open(); await page.waitForSelector("#hold:not([hidden])"); await page.evaluate(() => document.getElementById("hold").click()); await page.waitForTimeout(200);
    check("nothing on the homepage moves while paused", await running(page) === 0);
    /* What appears only once must not stay invisible */
    await page.waitForSelector("#term-here .answer"); await jump(page, ".split"); await page.fill("#term-here input", "whoami"); await page.press("#term-here input", "Enter"); await page.hover(".feats li:nth-child(1) a"); await page.waitForTimeout(700);
    check("terminal answers can be seen while paused", await page.evaluate(() => [...document.querySelectorAll("#term-here .answer:last-child > *")].every(e => getComputedStyle(e).opacity === "1")));
    check("the screens of the wall are plain links without the live room", await (async () => { const [a] = await Promise.all([page.waitForRequest(r => /projects\/aws-cloudtrail\/$/.test(r.url()), { timeout: 5000 }).catch(() => null), page.click(".wall a:nth-child(5)")]); const flew = await page.evaluate(() => !!document.querySelector(".dive")).catch(() => false); await page.waitForURL(/aws-cloudtrail/); await page.goBack(); await page.waitForSelector(".wall"); return !!a && !flew; })());
    check("without a graphics card the still picture stays", await page.evaluate(() => !document.getElementById("opscenter").matches(".on") && document.querySelector(".room img").naturalWidth > 0));
    await page.context().close();
  }

  async function scenes() {
    const context = await browser.newContext({ viewport: { width: 820, height: 560 } });
    const page = await context.newPage();
    page.on("pageerror", e => /ViewTransition opt-in disabled/.test(e.message) || errors.push(e.message));
    /* Keep the direction of the camera that is sent to the graphics card, to compare before and after a drag */
    await page.addInitScript(() => { const name = new WeakMap(), P = WebGLRenderingContext.prototype, u = P.uniform1f, find = P.getUniformLocation; P.getUniformLocation = function (p, n) { const at = find.call(this, p, n); if (at) name.set(at, n); return at; }; P.uniform1f = function (at, v) { if (at && name.get(at) === "yaw") window.turn = v; return u.call(this, at, v); };
      const four = P.uniform4f; P.uniform4f = function (at, ...v) { if (at && name.get(at) === "lit") window.lit = v; return four.call(this, at, ...v); };
      window.draws = {}; const d = P.drawArrays; P.drawArrays = function (...a) { draws[this.canvas.id] = (draws[this.canvas.id] || 0) + 1; return d.apply(this, a); }; });
    await card(page); await page.goto(url);
    const on = id => page.waitForSelector(`#${id}.on`, { timeout: 15000 }).then(() => true, () => false);
    const count = async (id, wait = 500) => { await page.evaluate(() => { window.draws = {}; }); await page.waitForTimeout(wait); return page.evaluate(id => draws[id] || 0, id); };
    check("with a graphics card the live operations center takes over", await on("opscenter"));
    check("the airfield does not load until the visitor gets close to it", await page.evaluate(() => !performance.getEntriesByType("resource").some(r => /airfield\.js/.test(r.name))));
    await page.hover(".wall a:nth-child(7)"); const bright = await until(page, () => window.lit?.[0] === 6 && lit[1] > .8);
    await page.hover("h1"); check("a screen of the wall lights up under the pointer, and goes back after it", bright && await until(page, () => lit[0] === -1 && lit[3] < .1));
    /* Into a screen and back */
    await page.focus(".wall a:nth-child(2)"); await page.keyboard.press("Enter");
    const flying = await until(page, () => document.querySelector(".dive")), landed = await page.waitForURL(/secure-network-architecture/, { timeout: 8000 }).then(() => true, () => false);
    await page.goBack(); await page.waitForSelector(".wall");
    check("the camera flies into a screen, opens the project, and the room is itself again on the way back", flying && landed && await until(page, () => !document.querySelector(".dive")) && await on("opscenter"));
    const busy = await count("opscenter");
    await page.evaluate(() => document.getElementById("hold").click()); await page.waitForTimeout(300);
    const paused = await count("opscenter"); await page.evaluate(() => document.getElementById("hold").click());
    await jump(page, "#experience", 0);
    check("the live airfield takes over in Experience", await on("airfield"));
    await page.waitForTimeout(400); const away = await count("opscenter"), field = await count("airfield");
    check("the operations center stops drawing when it is off the screen", busy > 0 && away === 0, `${busy} then ${away}`);
    check("the pause button stops the operations center", paused === 0);
    await page.waitForFunction(() => window.turn !== undefined);
    const spot = await page.evaluate(() => { const r = document.getElementById("airfield").getBoundingClientRect(); return [r.x + r.width * .75, Math.max(120, r.y + r.height * .4)]; }), was = await page.evaluate(() => turn);
    await page.mouse.move(...spot); await page.mouse.down(); await page.mouse.move(spot[0] - 120, spot[1], { steps: 4 }); await page.waitForTimeout(250);
    const now = await page.evaluate(() => turn); await page.mouse.up();
    check("the airfield turns when you drag it, but not too far", field > 0 && Math.abs(now - was) > .05 && Math.abs(now) < .35, (now - was).toFixed(2) + " radians");
    await jump(page, "#education"); await page.waitForTimeout(400);
    check("the airfield stops drawing when it is off the screen", await count("airfield") === 0);
    await context.close();
    /* A slow computer goes back to the still picture. The canvas must fade out before it is switched off, because then it turns white. */
    const slow = await browser.newContext({ viewport: { width: 820, height: 560 } }), late = await slow.newPage();
    late.on("pageerror", e => errors.push(e.message)); await card(late);
    await late.addInitScript(() => { const raf = requestAnimationFrame.bind(window); let t = 0; window.requestAnimationFrame = f => raf(() => f(t += 45)); const end = WebGLRenderingContext.prototype.getExtension; WebGLRenderingContext.prototype.getExtension = function (n) { const e = end.call(this, n); if (n !== "WEBGL_lose_context" || !e) return e; return { loseContext: () => { if (this.canvas.id === "opscenter") window.seen = getComputedStyle(this.canvas); if (window.seen) window.seen = seen.opacity + " " + seen.visibility; e.loseContext(); } }; }; });
    await late.goto(url);
    check("a slow computer goes back to the still picture without a white flash", await until(late, () => window.seen === "0 hidden", null, 20000), await late.evaluate(() => String(window.seen)));
    await slow.close();
    /* A browser that can't do WebGL at all */
    const none = await browser.newContext({ viewport: { width: 1366, height: 768 } }), bare = await none.newPage();
    bare.on("pageerror", e => errors.push(e.message));
    await bare.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k.includes("webgl") ? null : get.call(this, k, ...a); }; });
    await bare.goto(url); await bare.waitForTimeout(1500);
    check("without WebGL the still picture stays and nothing breaks", await bare.evaluate(() => !document.querySelector("canvas.on") && document.querySelector(".room img").naturalWidth > 0 && !!document.querySelector(".board .hub")));
    await none.close();
  }

  /* The first visit: the room starts in the dark, its screens come on one after another, and the camera goes back until the whole room is there */
  async function opening() {
    /* What is sent to the graphics card: off (how much every lamp still has to go), and box (where the room is). The clock only moves when the test says so. */
    const watch = page => page.addInitScript(() => { const name = new WeakMap(), P = WebGLRenderingContext.prototype, find = P.getUniformLocation, list = P.uniform1fv, four = P.uniform4f; window.sent = {};
      P.getUniformLocation = function (p, n) { const at = find.call(this, p, n); if (at) name.set(at, n); return at; };
      P.uniform1fv = function (at, v) { if (at && this.canvas.id === "opscenter") { sent.off = [...v]; (window.first ??= [...v]); } return list.call(this, at, v); };
      P.uniform4f = function (at, ...v) { if (at && this.canvas.id === "opscenter" && name.get(at) === "box") { sent.box = v; window.start ??= v; } return four.call(this, at, ...v); };
      window.clock = 0; window.goal = 1e9; performance.now = () => clock; const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = f => raf(() => { if (window.zero === undefined && window.first) { window.zero = clock; goal = clock; } if (clock < goal && f.name === "tick") clock += 25; f(clock); }); });
    const visit = async (to = "", more = {}, before) => { const { referer, ...rest } = more, page = await (await browser.newContext({ viewport: { width: 1000, height: 600 }, ...rest })).newPage(); page.on("pageerror", e => errors.push(e.message)); await card(page); await watch(page); await before?.(page); await page.goto(url + to, { referer }); return page; };
    const page = await visit(), when = async s => { await page.evaluate(s => { goal = zero + s * 1000; }, s); await until(page, () => clock >= goal, null, 30000); await page.waitForTimeout(150); return page.evaluate(() => [sent.off, sent.box]); };
    check("on a first visit the room starts in the dark, with the text there from the start", await until(page, () => window.first, null, 20000) && await page.evaluate(() => first.length === 10 && first.every(v => v === 1) && document.querySelector(".hero .intro").checkVisibility({ opacityProperty: true }) && [...document.querySelectorAll(".hero h1, .hero .btn, .creds a")].every(e => getComputedStyle(e).opacity === "1")));
    const steps = []; for (const s of [.6, .95, 1.3, 1.65, 2, 3.7]) steps.push(await when(s));
    const lit = steps.map(([off]) => off.slice(0, 8).filter(v => v < .5).length);
    check("the eight screens come on one after another, then the monitors and the ceiling", lit.every((n, i) => !i || n >= lit[i - 1]) && lit[0] >= 1 && lit[0] <= 2 && lit[2] > lit[0] && lit[2] < 8 && lit[4] === 8 && steps[4][0][9] > .5 && steps[5][0].every(v => v === 0), lit.join() + " | " + steps[4][0].slice(8).map(v => v.toFixed(2)));
    const wide = [await page.evaluate(() => start), ...steps.map(s => s[1])].map(b => b[2]);
    check("the camera goes back until the whole room is there", wide.every((w, i) => !i || w <= wide[i - 1] + .5) && wide[0] > wide.at(-1) * 1.35 && Math.abs(wide.at(-1) - await page.$eval("#opscenter-box", e => e.getBoundingClientRect().width)) < 1, wide.map(Math.round).join());
    await page.context().close();
    /* Any input finishes it quickly */
    const quick = await visit(); await until(quick, () => window.first, null, 20000); await quick.keyboard.press("Tab"); await quick.evaluate(() => { goal = zero + 800; }); await until(quick, () => clock >= goal, null, 20000); await quick.waitForTimeout(150);
    check("a key press finishes it quickly", await quick.evaluate(() => sent.off.every(v => v === 0))); await quick.context().close();
    /* No opening for someone who comes back, goes straight to a section, or wants less motion */
    const plain = async (to, more, before) => { const p = await visit(to, more, before), live = await p.waitForSelector("#opscenter.on", { timeout: 15000 }).then(() => true, () => false), out = await p.evaluate(() => [window.first?.every(v => v === 0) ?? null, getComputedStyle(document.querySelector(".hero .scene")).opacity, performance.getEntriesByType("resource").some(r => /room-light/.test(r.name))]); await p.context().close(); return [live, ...out].join(); };
    const back = await plain("", { referer: url + at("cloudtrail") }), hash = await plain("#home");
    check("coming from a project page, or to a section, the room is simply lit", back === "true,true,1,false" && hash === "true,true,1,false", back + " " + hash);
    const calm = await open({ reducedMotion: "reduce" }); await calm.waitForTimeout(500);
    check("with reduced motion the lights are on at once", await calm.evaluate(() => getComputedStyle(document.querySelector(".hero .scene")).opacity === "1" && !document.getAnimations().length && !document.querySelector(".opens"))); await calm.context().close();
    /* Without a graphics card, and without scripts, the lights of the still picture come up by themselves */
    for (const [what, more] of [["a graphics card", {}], ["scripts", { javaScriptEnabled: false }]]) {
      const still = await (await browser.newContext({ viewport: { width: 1366, height: 768 }, ...more })).newPage(); await still.goto(url); await still.waitForTimeout(3600);
      const shot = await still.screenshot({ clip: { x: 700, y: 180, width: 500, height: 260 } }), light = await still.locator(".hero .scene").evaluate(e => getComputedStyle(e).opacity).catch(() => "1");
      check(`without ${what} the lights of the still picture come up`, light === "1" && shot.length > 60000, light + " " + shot.length); await still.context().close();
    }
  }

  /* The first screen of every project page: one picture from edge to edge, with the title on it */
  async function posters() {
    const films = ["cloudtrail", "llmnr", "phishing"];
    for (const [size, more] of [["computer", { viewport: { width: 1366, height: 768 } }], ["phone", { ...devices["iPhone 13"], defaultBrowserType: undefined }], ["turned phone", { viewport: { width: 844, height: 390 } }]]) {
      const bad = [];
      await Promise.all(pages.map(async ([id]) => {
        const page = await open({ to: at(id), ...more, reducedMotion: "reduce" }); await page.waitForTimeout(400);
        const v = await page.evaluate(async () => {
          const set = document.querySelector(".set"), img = set.querySelector("img"), a = set.getBoundingClientRect(), box = s => document.querySelector(s).getBoundingClientRect(); await img.decode();
          return { cover: a.left <= 0 && a.right >= innerWidth && a.top <= 0 && a.bottom >= innerHeight - 1, src: img.currentSrc.split("/").pop(), big: img.naturalWidth, title: box("h1").top > box(".back").bottom - 1 && box("h1").top > box(".bar").bottom, lead: box(".lead").bottom, sheet: box(".sheet").bottom, tall: innerHeight, side: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll("h1").length, name: getComputedStyle(img).viewTransitionName, free: box("h1").top };
        });
        const phone = size === "phone", ok = v.cover && v.src === (phone ? "poster-tall.webp" : "poster.webp") && v.big === (phone ? 1080 : 2400) && v.title && v.side <= 0 && v.h1 === 1 && v.name === "picture" && (size === "computer" ? v.sheet <= v.tall : size === "phone" ? v.lead <= v.tall && v.free > v.tall * .34 : true);
        if (!ok) bad.push(id + JSON.stringify(v)); await page.context().close();
      }));
      check(`on a ${size} every project page opens with a full picture and its title`, !bad.length, bad.slice(0, 2).join(" "));
    }
    /* With a graphics card the camera goes forward while the page scrolls, and nothing is drawn once the picture is gone */
    await Promise.all(pages.filter(([id]) => !films.includes(id)).map(async ([id]) => {
      const page = await (await browser.newContext({ viewport: { width: 700, height: 420 } })).newPage(); page.on("pageerror", e => errors.push(id + " " + e.message)); await card(page);
      await page.addInitScript(() => { const name = new WeakMap(), P = WebGLRenderingContext.prototype, one = P.uniform1f, find = P.getUniformLocation, d = P.drawArrays; window.draws = 0;
        P.getUniformLocation = function (p, n) { const at = find.call(this, p, n); if (at) name.set(at, n); return at; }; P.uniform1f = function (at, v) { if (at && name.get(at) === "push") window.push = v; return one.call(this, at, v); }; P.drawArrays = function (...a) { draws++; return d.apply(this, a); };
        let now = 0, due = []; window.requestAnimationFrame = run => { if (due.push(run) === 1) setTimeout(() => { const all = due; due = []; now += 16; for (const f of all) f(now); }, 8); return due.length; }; });
      await page.goto(url + at(id)); const live = await page.waitForSelector("#poster.on", { timeout: 15000 }).then(() => true, () => false);
      await page.waitForTimeout(1500); const from = await page.evaluate(() => push); await page.evaluate(() => scrollTo({ top: innerHeight * .6, behavior: "instant" }));
      const deeper = await until(page, was => push > was + .15, from); await page.evaluate(() => scrollTo({ top: innerHeight * 1.6, behavior: "instant" })); await page.waitForTimeout(500);
      await page.evaluate(() => { draws = 0; }); await page.waitForTimeout(400); const after = await page.evaluate(() => draws);
      check(`${id}: the camera goes into the picture as the page scrolls, and stops when it is gone`, live && deeper && after === 0, [live, from, await page.evaluate(() => push), after].join());
      await page.context().close();
    }));
    /* Each picture has its near map in the same shape, and the paths of the lights stay in the picture */
    const page = await open({ to: at("network") }), sizes = await page.evaluate(async list => {
      const { paths } = await import("/js/paths.js"), size = async src => { const i = new Image(); i.src = src; await i.decode(); return i.naturalWidth / i.naturalHeight; }, bad = [];
      for (const [id, folder] of list) for (const kind of ["wide", "tall"]) {
        const file = `/${folder}poster${kind === "tall" ? "-tall" : ""}`, a = await size(file + ".webp"), b = await size(file + "-depth.webp"), p = paths[id]?.[kind];
        if (Math.abs(a / b - 1) > .01 || !p || p.goal.some(v => v < 0 || v > 1) || p.cables.some(c => (c.length - 1) % 3 || c[0] !== 0 && c[0] !== 1 || c.some((v, i) => i % 3 === 0 && i && (v < 0 || v > 1)))) bad.push(id + " " + kind);
      }
      return bad.join();
    }, pages.filter(([id]) => !films.includes(id)).map(([id]) => [id, at(id)]));
    check("every picture fits its near map and its paths", sizes === "", sizes); await page.context().close();
    /* The three films: the title first, one screen further down the replay with its stages, and no empty screen without scripts */
    await Promise.all(films.map(async id => {
      const page = await open({ to: at(id), viewport: { width: 1366, height: 768 } }); await page.waitForSelector("#replay.drawn"); await page.waitForTimeout(900);
      const top = await page.evaluate(() => document.querySelector("#play").getBoundingClientRect().top >= innerHeight); await second(page); await page.waitForTimeout(700);
      const v = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), a = r("#events"), b = r(".cinema :is(figcaption, .beats)"); return a.top === 0 && Math.abs(a.bottom - innerHeight) < 1 && b.bottom <= innerHeight + 1 && b.top > innerHeight * .55 && r(".cinema > .title").bottom < 1 && r("#play").bottom < b.top; });
      const plain = await open({ to: at(id), viewport: { width: 1366, height: 768 }, javaScriptEnabled: false }), bare = await plain.locator(".film").evaluate(e => e.offsetHeight / innerHeight).catch(() => null), seen = (await plain.locator(".film").boundingBox()).height / 768;
      check(`${id}: the title, then the replay with its stages, and one screen without scripts`, top && v && seen <= 1.01, [top, v, bare, seen].join());
      await page.context().close(); await plain.context().close();
      /* Part of the way there, the scene stands below the title, never behind it: the highest red point of the picture, against the lower edge of the title */
      for (const [width, height] of [[393, 780], [1366, 768]]) for (const reducedMotion of ["reduce", "no-preference"]) {
        const half = await open({ to: at(id), viewport: { width, height }, reducedMotion }), out = []; await half.waitForSelector("#replay.drawn");
        await half.locator("#steps button").nth(id === "phishing" ? 2 : 3).evaluate(b => b.click()); /* a stage with red in it */
        for (const rest of [Math.round(height * .29), 90]) {
          await half.evaluate(rest => scrollTo({ top: document.querySelector(".cinema > .title").offsetHeight - rest, behavior: "instant" }), rest); await half.waitForTimeout(reducedMotion === "reduce" ? 250 : 2200);
          out.push(await half.$eval("#events", (c, rest) => { const copy = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }), pen = copy.getContext("2d", { willReadFrequently: true }); pen.drawImage(c, 0, 0); const d = pen.getImageData(0, 0, c.width, c.height).data; let y = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 140 && d[i + 3] > 180) { y = Math.floor(i / 4 / c.width); break; } return Math.round(y * c.clientHeight / c.height) - Math.max(rest, document.querySelector(".bar").offsetHeight); }, rest));
        }
        check(`${id} at ${width}px${reducedMotion === "reduce" ? " with reduced motion" : ""}: the title never covers the replay`, out.every(n => n > 0 && n < height * .6), out.join());
        await half.context().close();
      }
    }));
  }

  /* Smooth movement: every picture on phones too, the same speed on every screen, fewer pixels before it stutters, and pages that are fetched early */
  async function smooth() {
    /* The time between two pictures is made up, so the result does not depend on this computer. It can depend on how many pixels the room has.
       The drawing itself is left out, because only its timing counts here. */
    const visit = async (to, pause, more = {}) => {
      const page = await (await browser.newContext({ viewport: { width: 820, height: 560 }, ...more })).newPage(); page.on("pageerror", e => errors.push(e.message)); await card(page);
      await page.addInitScript(`{ const name = new WeakMap(), P = WebGLRenderingContext.prototype, find = P.getUniformLocation, one = P.uniform1f, pause = ${pause}; let due = [], first = 0; Object.assign(window, { now: 0, turns: 0, drawn: new Set(), way: [], size: 0 });
        P.getUniformLocation = function (p, n) { const at = find.call(this, p, n); if (at) name.set(at, n); return at; };
        P.uniform1f = function (at, v) { if (at && name.get(at) === "push") way.push([now, v]); return one.call(this, at, v); };
        for (const k of ["drawArrays", "drawElements"]) P[k] = function () { drawn.add(turns); first ||= this.canvas.width * this.canvas.height; size = this.canvas.width * this.canvas.height / first; };
        window.requestAnimationFrame = run => { if (due.push(run) === 1) setTimeout(() => { const all = due; due = []; turns++; now += pause(size); for (const f of all) f(now); }, 4); return due.length; }; }`);
      await page.goto(url + to); return page;
    };
    const after = (page, ms) => page.evaluate(() => now).then(from => until(page, end => now > end, from + ms, 20000));
    const on = (page, id) => page.waitForSelector(`#${id}.on`, { timeout: 15000 }).then(() => true, () => false);
    await Promise.all([
      (async () => {
        const out = [];
        for (const [to, id] of [["", "opscenter"], [at("network"), "poster"]]) {
          const page = await visit(to, "() => 16.7", { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }); await on(page, id); await until(page, () => !document.querySelector(".opens")); await after(page, 300);
          await page.evaluate(() => { drawn.clear(); window.from = turns; }); await after(page, 1500); out.push(await page.evaluate(() => drawn.size / (turns - from))); await page.context().close();
        }
        check("phones draw every picture of the scenes, not half of them", out.every(n => n > .96), out.map(n => n.toFixed(2)).join());
      })(),
      (async () => {
        const out = [];
        for (const pause of [33.4, 16.7, 8.35]) {
          const page = await visit("#home", `() => ${pause}`); await on(page, "opscenter"); await after(page, 1200);
          await page.evaluate(() => { dispatchEvent(new Event("wheel")); way.length = 0; window.from = now; scrollTo({ top: 280, behavior: "instant" }); }); await after(page, 600);
          out.push(await page.evaluate(() => [100, 200, 400].map(ms => way.reduce((a, b) => Math.abs(b[0] - from - ms) < Math.abs(a[0] - from - ms) ? b : a)[1]))); await page.context().close();
        }
        check("the camera moves equally fast at 30, 60 and 120 pictures a second", [0, 1, 2].every(i => Math.max(...out.map(o => o[i])) - Math.min(...out.map(o => o[i])) < .09) && out[1][0] < out[1][2] - .1, out.map(o => o.map(n => n.toFixed(2)).join(" ")).join(" | "));
      })(),
      (async () => {
        const saver = await visit("", "() => 33.4"); await on(saver, "opscenter"); await after(saver, 9000);
        const kept = await saver.evaluate(() => [size, document.querySelector("#opscenter").matches(".on")]); await saver.context().close();
        check("a phone that saves power at 30 pictures a second keeps the live scene, and keeps it sharp", kept[0] === 1 && kept[1], kept.join());
        const weak = await visit("", "size => size > .5 ? 36 : 16.7"); await on(weak, "opscenter"); await after(weak, 6000);
        const less = await weak.evaluate(() => [size, document.querySelector("#opscenter").matches(".on")]); await weak.context().close();
        check("a device that can't keep up gets fewer pixels and keeps moving", less[0] < .5 && less[0] > .2 && less[1], less.join());
      })(),
      (async () => {
        const page = await visit("", "() => 16.7"); await on(page, "opscenter");
        await page.evaluate(() => scrollTo({ top: document.getElementById("experience").offsetTop - innerHeight * 3, behavior: "instant" }));
        check("the airfield is ready before it comes into view", await on(page, "airfield") && await page.evaluate(() => document.getElementById("airfield").getBoundingClientRect().top > innerHeight * 1.2)); await page.context().close();
      })(),
      (async () => {
        const wanted = async (more, act) => { const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 }, ...more })).newPage(), got = []; page.on("pageerror", e => errors.push(e.message)); if (more.saves) await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } })); await page.goto(url); await page.waitForTimeout(1200); page.on("request", r => got.push(r.url().slice(url.length).split("?")[0])); await act(page); const found = () => got.filter(f => /secure-network|project\.|resume/.test(f) && !/thumb/.test(f)); for (let i = 0; i < 40 && found().length < 4 && (i < 4 || found().length); i++) await page.waitForTimeout(200); await page.waitForTimeout(300); await page.context().close(); return found().sort().join(); };
        const rest = page => page.hover(".wall a:nth-child(2)"), dir = "projects/secure-network-architecture/", files = pic => ["js/project.js", "project.css", dir, dir + pic].sort().join();
        const [mouse, again, touch, key, saves, none] = await Promise.all([wanted({}, rest), wanted({}, async p => { await rest(p); await p.waitForTimeout(500); await p.hover("h1"); await rest(p); }),
          wanted({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }, p => p.evaluate(() => document.querySelector("#network a").dispatchEvent(new TouchEvent("touchstart", { bubbles: true })))),
          wanted({}, p => p.focus("#network a")), wanted({ saves: true }, rest), wanted({}, p => p.hover("h1"))]);
        check("resting on a project, touching it or reaching it with the keyboard fetches its page and picture", mouse === files("poster.webp") && again === mouse && [...new Set(key.split(","))].join() === mouse && touch === files("poster-tall.webp"), [mouse, again, key, touch].join(" | "));
        check("nothing is fetched early without a reason, or when the visitor saves data", !saves && !none, saves + " | " + none);
      })()
    ]);
  }

  /* One camera through the page: into the operations center, over the airfield, away from the Earth */
  async function journey() {
    const context = await browser.newContext({ viewport: { width: 640, height: 480 } }), page = await context.newPage(); page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => { const name = new WeakMap(), P = WebGLRenderingContext.prototype, u = P.uniform1f, three = P.uniform3fv, find = P.getUniformLocation; window.sent = {};
      P.getUniformLocation = function (p, n) { const at = find.call(this, p, n); if (at) name.set(at, n); return at; }; P.uniform1f = function (at, v) { if (at) sent[name.get(at)] = v; return u.call(this, at, v); }; P.uniform3fv = function (at, v) { if (at && name.get(at) === "eye") window.eye = [...v]; return three.call(this, at, v); };
      /* The test browser draws slowly. This clock hides that, so the live scenes stay on. */
      let now = 0, due = []; window.requestAnimationFrame = run => { if (due.push(run) === 1) setTimeout(() => { const all = due; due = []; now += 16; for (const f of all) f(now); }, 4); return due.length; }; });
    await card(page); await page.goto(url); const on = id => page.waitForSelector(`#${id}.on`, { timeout: 15000 }).then(() => true, () => false); await on("opscenter"); await until(page, () => !document.querySelector(".opens"));
    /* The camera follows the page: forward into the room, */
    const flat = await page.evaluate(() => sent.push); await page.evaluate(() => scrollTo({ top: innerHeight * .5, behavior: "instant" }));
    check("the camera goes forward into the room as the page scrolls", await until(page, was => sent.push > was + .4, flat), flat?.toFixed(2) + " to " + (await page.evaluate(() => sent.push)).toFixed(2));
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); check("and back again", await until(page, () => sent.push < .1));
    /* in for a landing, out along the runway, */
    /* Waits until the camera has arrived. It keeps drifting a little. */
    const settle = async read => { let a = NaN; for (let i = 0; i < 40; i++) { await page.waitForTimeout(220); const b = await page.evaluate(read); if (Math.abs(b - a) < 1.5) return; a = b; } };
    const part = async top => { await page.evaluate(top => scrollBy({ top: document.getElementById("experience").getBoundingClientRect().top - innerHeight * top, behavior: "instant" }), top); await on("airfield"); await settle(() => eye[2]); return page.evaluate(() => eye); };
    const [high, low, out] = [await part(.6), await part(-.1), await part(-.55)];
    check("the camera lands at the airfield and leaves along the runway", high[1] > low[1] + 100 && high[2] > low[2] + 300 && out[1] > low[1] + 5 && out[2] < low[2] - 40, [high, low, out].map(e => e.map(Math.round).join(" ")).join(" | "));
    /* and away from the Earth */
    await page.evaluate(() => scrollBy({ top: document.getElementById("contact").getBoundingClientRect().bottom - innerHeight * 1.6, behavior: "instant" }));
    const planet = await on("horizon"); await settle(() => sent.radius); const close = await page.evaluate(() => sent.radius); await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" })); await until(page, () => sent.dawn > .97);
    const whole = await page.evaluate(() => [sent.radius, sent.dawn]); check("the camera moves away from the Earth as the sun comes up", planet && close > whole[0] * 1.15 && whole[1] > .97, [close, ...whole].map(n => n?.toFixed(2)).join());
    await context.close();
  }

  /* The hall behind the middle of the page, and the flight from one project to the next */
  async function hall() {
    const context = await browser.newContext({ viewport: { width: 1010, height: 610 } }), page = await context.newPage(); page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => { const name = new WeakMap(), P = WebGLRenderingContext.prototype, one = P.uniform1f, three = P.uniform3f, find = P.getUniformLocation, d = P.drawArrays; Object.assign(window, { sent: {}, draws: {}, shows: [] });
      P.getUniformLocation = function (p, n) { const at = find.call(this, p, n); if (at) name.set(at, this.canvas.id + " " + n); return at; };
      P.uniform1f = function (at, v) { if (at) { sent[name.get(at)] = v; if (name.get(at) === "tour show") shows.push(v); } return one.call(this, at, v); };
      P.uniform3f = function (at, ...v) { if (at && name.get(at) === "hall eye") window.eye = v; return three.call(this, at, ...v); };
      P.drawArrays = function (...a) { draws[this.canvas.id] = (draws[this.canvas.id] || 0) + 1; return d.apply(this, a); };
      let now = 0, due = []; window.requestAnimationFrame = run => { if (due.push(run) === 1) setTimeout(() => { const all = due; due = []; now += 16; for (const f of all) f(now); }, 4); return due.length; }; });
    await card(page); await page.goto(url); const on = id => page.waitForSelector(`#${id}.on`, { timeout: 15000 }).then(() => true, () => false);
    const go = (id, part) => page.evaluate(([id, part]) => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY - innerHeight * part, behavior: "instant" }), [id, part]);
    const count = async id => { await page.evaluate(() => { window.draws = {}; }); await page.waitForTimeout(400); return page.evaluate(id => draws[id] || 0, id); };
    const settle = async () => { let a = NaN; for (let i = 0; i < 40; i++) { await page.waitForTimeout(160); const b = await page.evaluate(() => eye[2]); if (Math.abs(b - a) < .02) break; a = b; } return page.evaluate(() => ({ z: eye[2], light: sent["hall power"], dim: sent["hall veil"] })); };
    const lit = (light, dim) => until(page, ([light, dim]) => sent["hall power"] > light && sent["hall veil"] > dim, [light, dim], 12000);
    await on("opscenter"); await go("about", .3); const live = await on("hall"); await lit(.8, 0); const a = await settle(); await go("overview", .3); await lit(.95, .4); const b = await settle();
    check("the camera walks along the hall as the page scrolls, and it is darker behind text", live && b.z > a.z + 4 && a.light > .8 && b.dim > .4 && b.dim < .8, JSON.stringify([a, b]));
    /* The projects cover the hall */
    await go("projects", 0); const tour = await on("tour"), dark = () => until(page, () => getComputedStyle(document.getElementById("hall")).visibility === "hidden", null, 12000), off = await dark();
    check("nothing is drawn in the hall while a project fills the window", tour && off && await count("hall") === 0 && await count("tour") > 0, [tour, off].join());
    await page.evaluate(() => { shows.length = 0; }); await page.click("#strip button:nth-child(2)"); const over = await until(page, () => shows.length > 8 && shows.at(-1) === 1, null, 12000);
    const steps = await page.evaluate(() => shows.filter(v => v > .01 && v < .99)); check("the camera flies from one project into the next", steps.length > 5 && steps[0] < steps.at(-1) && over, steps.length + " steps");
    /* Out of the open end, where the airfield begins */
    await go("experience", 1); const c = await settle(); await go("experience", .46); const d = await settle();
    check("the hall opens at its end, right before the airfield", c.z > 45 && c.z < 62 && d.z > 59 && d.light > .1, JSON.stringify([c, d]));
    await go("experience", -.1); check("and it rests from there on", await dark() && await count("hall") === 0);
    await context.close();
    /* Without a graphics card, and without scripts, a still picture is there */
    const still = await open({ viewport: { width: 1366, height: 768 } }); await jump(still, "#overview", 200); await still.waitForTimeout(700);
    check("without a graphics card the hall is a still picture", await still.evaluate(async () => { const i = document.querySelector(".hall img"); await i.decode(); return /hall-still\.webp$/.test(i.currentSrc) && getComputedStyle(i).opacity === "0.55" && !document.querySelector("#hall.on") && Math.abs(document.querySelector(".hall").getBoundingClientRect().top) < 1; }));
    await still.context().close();
    /* A size where one row and one column of pixels look exactly along the hall. They must not come out black. */
    const level = await (await browser.newContext({ viewport: { width: 401, height: 675 } })).newPage(); level.on("pageerror", e => errors.push(e.message)); await card(level);
    await level.addInitScript(() => { window.worst = 9; window.read = 0; const P = WebGLRenderingContext.prototype, d = P.drawArrays; Math.sin = (sin => x => window.calmly ? 0 : sin(x))(Math.sin);
      P.drawArrays = function (...a) { d.apply(this, a); if (this.canvas.id !== "hall" || !window.calmly) return; const w = this.drawingBufferWidth, h = this.drawingBufferHeight, o = new Uint8Array(w * h * 4); if (w !== 401 || h !== 675) return; this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, o); read++;
        const rows = [], cols = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, s = o[i] + o[i + 1] + o[i + 2]; rows[y] = (rows[y] || 0) + s / w; cols[x] = (cols[x] || 0) + s / h; }
        for (const list of [rows, cols]) for (let i = 4; i < list.length - 4; i++) worst = Math.min(worst, list[i] / Math.min(list[i - 4], list[i + 4])); }; });
    await level.goto(url); await jump(level, "#about", 200); await level.waitForSelector("#hall.on", { timeout: 15000 }).catch(() => {}); await level.evaluate(() => { window.calmly = true; }); await until(level, () => read > 2, null, 9000);
    check("no row or column of the hall is black", await level.evaluate(() => read > 2 && worst > .7), await level.evaluate(() => read + " pictures, " + worst.toFixed(2))); await level.context().close();
    /* The first screen: nothing jumps while it loads, and the links stay on the screens of the video wall */
    const top = await (await browser.newContext({ viewport: { width: 1350, height: 940 } })).newPage(); top.on("pageerror", e => errors.push(e.message));
    await top.addInitScript(() => { window.jumps = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) jumps += e.value; }).observe({ type: "layout-shift", buffered: true }); });
    await top.goto(url); await top.waitForTimeout(1500); check("nothing jumps while the first screen loads", await top.evaluate(() => jumps) < .02, String(await top.evaluate(() => jumps)));
    const apart = () => top.evaluate(() => { const r = e => e.getBoundingClientRect(), wall = r(document.querySelector(".wall")), scene = r(document.querySelector(".hero .scene")); return Math.max(...["left", "top", "width", "height"].map(k => Math.abs(wall[k] - scene[k]))); });
    const off0 = await apart(); await top.evaluate(() => scrollTo({ top: 260, behavior: "instant" })); await top.waitForTimeout(200); const off1 = await apart();
    check("the links stay on the screens while the page moves", off0 < 1 && off1 < 1, [off0, off1].join());
    const under = () => top.evaluate(() => { const r = document.querySelector(".wall a:nth-child(6)").getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest(".wall"); });
    const open1 = await under(); await top.evaluate(() => scrollTo({ top: 560, behavior: "instant" })); await top.waitForTimeout(200); const open2 = await under();
    await top.keyboard.press("Tab"); await top.evaluate(() => scrollTo({ top: 560, behavior: "instant" })); await top.waitForTimeout(150); await top.focus(".wall a:nth-child(6)"); await top.waitForTimeout(200);
    check("they rest once the page covers them, and the keyboard brings them back", open1 && !open2 && await top.evaluate(() => scrollY) < 300, [open1, open2, await top.evaluate(() => scrollY)].join());
    await top.context().close();
  }

  async function marks() {
    const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => { window.made = 0; const Real = AudioContext; window.AudioContext = class extends Real { constructor() { super(); made++; } }; });
    await page.goto(url); await page.waitForTimeout(500);
    await page.click(".hero h1"); await page.click("#open-term"); await page.keyboard.type("help"); await page.keyboard.press("Escape");
    check("the site makes no sound and has no sound button", await page.evaluate(() => made === 0 && !document.querySelector("#sound, [href='#i-mute'], [href='#i-loud']")) && !fs.existsSync(path.join(root, "js/sound.js")));
    await page.hover(".hero .btn.main"); await page.waitForTimeout(400);
    const box = await page.evaluate(() => { const r = document.querySelector(".reticle"), b = document.querySelector(".hero .btn.main").getBoundingClientRect(), q = r.getBoundingClientRect(); return { on: r.matches(".on"), fits: Math.abs(q.left - b.left + 5) < 2 && Math.abs(q.width - b.width - 10) < 2, clicks: getComputedStyle(r).pointerEvents, cursor: getComputedStyle(document.body).cursor }; });
    check("corner marks lock on to a button without catching clicks or hiding the pointer", box.on && box.fits && box.clicks === "none" && box.cursor === "auto", JSON.stringify(box));
    await page.context().close();
  }

  /* The facts that have to be word for word, the monogram, and the controls in the header */
  async function facts() {
    const page = await open(), clean = s => s.replace(/\s+/g, " ").trim();
    const hero = clean(await page.innerText(".intro"));
    const lines = ["Eduardo Cabanillas", "Cybersecurity Graduate Seeking IT Support & SOC Roles", "Explore My Projects", "View Resume", "GitHub", "LinkedIn", "B.S.", "Completed November 2026", "M.S.", "Admitted · January 2027", "9 Certifications", "A+, Network+, Security+, CySA+, PenTest+ and more"];
    check("the first screen says exactly what it should, in order", lines.every((l, i) => hero.indexOf(l) >= 0 && (!i || hero.indexOf(l) > hero.indexOf(lines[i - 1]))) && !await page.$(".intro p"), lines.filter(l => !hero.includes(l)).join(" | "));
    const broken = [];
    for (const w of [320, 360, 390, 430, 600, 760, 761, 1000, 1001, 1280, 1366, 1440, 1600, 1920, 2560]) {
      await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(60);
      const rows = await page.$eval("h1 span", s => { const r = document.createRange(); r.selectNodeContents(s); return new Set([...r.getClientRects()].filter(x => x.width > 2).map(x => Math.round(x.top))).size; });
      if (rows !== 2) broken.push(w + ": " + rows);
    }
    check("the headline stands on two lines at every width", !broken.length, broken.join(" | "));
    await page.setViewportSize({ width: 1366, height: 768 });
    check("tab title", await page.title() === "Eduardo Cabanillas | Cybersecurity Portfolio");
    check("shared links use the same title", await page.getAttribute('meta[property="og:title"]', "content") === "Eduardo Cabanillas | Cybersecurity Portfolio");
    const icons = await page.$$eval('link[rel="icon"], link[rel="apple-touch-icon"]', l => Promise.all(l.map(async x => { const i = new Image(); i.src = x.href; await i.decode(); return [i.naturalWidth, x.sizes.value]; })));
    check("tab icons load in the sizes they claim", icons.length === 4 && icons[0][0] === 16 && icons[1][0] === 32 && icons[3][0] === 180, JSON.stringify(icons));
    await jump(page, "#skills"); await page.waitForSelector(".core svg");
    check("the symbol is in the middle of the skills map and drawn in the color of the text", await page.$eval(".core svg", s => s.querySelector('use[href="#ec"]') && s.getBoundingClientRect().width > 25 && getComputedStyle(s).color === "rgb(226, 232, 240)"));
    const head = [];
    for (const [w, only] of [[1440, "name"], [1261, "name"], [1170, "name"], [1169, "symbol"], [1001, "symbol"], [1000, "name"], [560, "name"], [559, "symbol"], [390, "symbol"], [320, "symbol"]]) {
      await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(60);
      const h = await page.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect(), nav = document.getElementById("nav"), next = innerWidth > 1000 ? nav.querySelector("a") : document.querySelector(".tools-bar"); return { name: box(".brand span").width, symbol: box(".brand svg").width, room: next.getBoundingClientRect().left - Math.max(box(".brand").right, box(".brand span").width > 2 ? box(".brand span").left + document.querySelector(".brand span").scrollWidth : 0), label: document.querySelector(".brand").textContent.trim() }; });
      if (!(only === "name" ? h.name > 150 && !h.symbol : h.name < 2 && h.symbol > 18) || h.room < 24 || h.label !== "Eduardo Cabanillas") head.push(w + " " + JSON.stringify(h));
    }
    check("the header shows the name, or the symbol where there is no room, never both", !head.length, head.join(" | "));
    await page.setViewportSize({ width: 1366, height: 768 });

    const school = await page.evaluate(() => { const text = e => e.textContent.replace(/\s+/g, " ").trim(), all = (s, from = document) => [...from.querySelectorAll(s)];
      return { degrees: all("#education article").map(a => ({ name: text(a.querySelector("h3")), school: text(a.querySelector(".tag")), facts: all(".facts > div", a).map(text), status: a.querySelector(".status") && text(a.querySelector(".status")) })), courses: Object.fromEntries(all(".courses section").map(s => [text(s.querySelector("h5")), all("li", s).map(text)])) }; });
    const courses = {
      "IT Support & Infrastructure": ["IT Foundations", "IT Applications", "Networks", "Linux Foundations", "Business of IT - Applications"],
      "Cybersecurity": ["Network and Security - Applications", "Cyber Defense and Countermeasures", "Penetration Testing and Vulnerability Analysis", "Digital Forensics in Cybersecurity", "Information Systems Security", "Introduction to Cryptography", "Software Security and Testing"],
      "Cloud & Automation": ["Managing Cloud Security", "Python for IT Automation", "Scripting and Programming - Foundations"],
      "Artificial Intelligence": ["Practical Applications of Prompt", "Introduction to AI and Security"],
      "Governance, Risk & Compliance": ["Managing Information Security", "Legal Issues in Information Security"],
      "Data & Analytics": ["Data Management - Foundations", "Data Analytics - Applications"]
    };
    check("all 21 courses in six groups, with their exact titles", JSON.stringify(school.courses) === JSON.stringify(courses) && Object.values(school.courses).flat().length === 21, JSON.stringify(school.courses));
    /* Three groups side by side on a computer, two on a tablet, one on a phone. The headings of a row line up, and no title is cut off. */
    const crooked = [];
    for (const [w, columns] of [[1920, 3], [1366, 3], [1101, 3], [1100, 2], [1024, 2], [768, 2], [761, 2], [760, 1], [390, 1], [320, 1]]) {
      await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(60);
      const c = await page.$$eval(".courses section", all => all.map(s => { const box = e => e.getBoundingClientRect(), r = box(s), icon = box(s.querySelector(".i")), h = s.querySelector("h5"), li = [...s.querySelectorAll("li")]; return { left: Math.round(r.left), right: r.right, top: Math.round(r.top), head: [h, li[0]].map(e => Math.round(box(e).top)).join(), end: Math.round(box(s.querySelector("ul")).bottom), inline: Math.abs(icon.left - box(li[0]).left) < 1, cut: [h, ...li].some(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) }; }));
      const good = c.every((s, i) => { const row = c.slice(i - i % columns, i - i % columns + columns); return s.inline && !s.cut && s.right <= w && s.left === c[i % columns].left && row.every(q => q.top === s.top && q.head === s.head) && (i < columns || Math.abs(s.top - Math.max(...c.slice(i - i % columns - columns, i - i % columns).map(q => q.end)) - 34) <= 3); });
      if (!good || new Set(c.map(s => s.left)).size !== columns) crooked.push(w + " " + JSON.stringify(c));
    }
    check("the course groups line up in three, two or one column, with nothing cut off", !crooked.length, crooked.join(" | "));
    await page.setViewportSize({ width: 1366, height: 768 });
    const [bachelor, master] = school.degrees;
    check("the bachelor's degree: name, school, date and program recognition", bachelor.name === "Bachelor of Science, Cybersecurity and Information Assurance" && bachelor.school === "Western Governors University" && bachelor.facts.some(f => /^Degree awarded ?November 24, 2026$/.test(f)), JSON.stringify(bachelor));
    check("the NSA line is about the program, not a certification of a person", bachelor.facts.some(f => /^Academic program recognition ?NSA Validated PoS and NSA CAE$/.test(f)) && await page.evaluate(() => document.body.textContent.match(/NSA Validated/g).length) === 1);
    check("the master's degree is admitted and has not started", master.name === "Master of Science, Cybersecurity and Information Assurance" && master.status === "Admitted · Starts January 2027" && !master.facts.length, JSON.stringify(master));
    check("no course codes", !/\b[CD]\d{3}\b/.test(await page.evaluate(() => document.getElementById("education").textContent)));

    /* The motion icon shows the state it is in, and its name comes up for the pointer and the keyboard */
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    const look = id => page.$eval(id, b => [[...b.querySelectorAll("svg")].filter(s => getComputedStyle(s).visibility === "visible").map(s => s.querySelector("use").getAttribute("href")).join(), b.dataset.tip, b.getAttribute("aria-pressed")].join(" "));
    const states = [await look("#hold")], playing = "#i-pause Pause motion false";
    await page.click("#hold"); states.push(await look("#hold")); await page.click("#hold"); states.push(await look("#hold"));
    check("the motion icon shows its real state", states.join("|") === [playing, "#i-play Play motion true", playing].join("|"), states.join(" | "));
    const tip = id => page.$eval(id, b => { const s = getComputedStyle(b, "::after"); return s.visibility === "visible" && +s.opacity > .9; });
    await page.mouse.move(400, 500); await page.waitForTimeout(400); const quiet = await tip("#hold");
    await page.hover("#hold"); await page.waitForTimeout(700); const pointed = await tip("#hold");
    await page.keyboard.press("Escape"); await page.waitForTimeout(250); const hushed = await tip("#hold");
    await page.mouse.move(400, 500); await page.focus("#nav a:last-child"); await page.keyboard.press("Tab"); await page.waitForTimeout(400); const tabbed = await tip("#hold");
    check("icon names show on hover and focus, and Escape hides them", !quiet && pointed && !hushed && tabbed, [quiet, pointed, hushed, tabbed].join());
    const size = await page.$$eval(".tools-bar > :not(.menu)", all => all.map(b => { const s = getComputedStyle(b), i = b.querySelector("svg").getBoundingClientRect(); return [b.getBoundingClientRect().height, i.width, s.borderTopLeftRadius].join(); }));
    const tight = [];
    for (const w of [320, 360, 374, 375, 390, 481, 760, 1001, 1099, 1100, 1170, 1261, 1341, 1366]) { await page.setViewportSize({ width: w, height: 768 }); await page.waitForTimeout(60); const gap = await page.evaluate(() => { const box = [document.querySelector(".brand svg"), document.querySelector(".brand span"), ...document.querySelectorAll("#nav a, .tools-bar > *")].map(e => e.getBoundingClientRect()).filter(r => r.width > 1); return Math.min(innerWidth - box.at(-1).right, ...box.slice(1).map((r, i) => r.left - box[i].right)); }); if (gap < 0) tight.push(`${w}: ${gap.toFixed(1)}`); }
    check("nothing in the header touches at any width", !tight.length, tight.join());
    check("header controls share one height, icon size and corner", new Set(size).size === 1, size.join(" "));
    await page.context().close();
  }

  async function access() {
    let page = await open({ reducedMotion: "reduce" });
    await page.waitForSelector("#skillbox.ready", { state: "attached" });
    await page.keyboard.press("Tab");
    check("first Tab stop skips to the content", (await page.evaluate(() => document.activeElement.textContent)).startsWith("Skip"));
    check("no motion when the visitor asks for less", await page.evaluate(() => document.getAnimations().length === 0 && document.getElementById("hold").hidden && !document.querySelector(".piece, .reticle, .wait, canvas.on")));
    check("no repeated ids", await page.evaluate(() => { const i = [...document.querySelectorAll("[id]")].map(e => e.id); return i.length === new Set(i).size; }));
    check("one main heading, and no skipped heading levels", await page.evaluate(() => { const h = [...document.querySelectorAll("h1, h2, h3, h4")].map(e => +e.tagName[1]); return h.filter(x => x === 1).length === 1 && h.every((x, i) => !i || x <= h[i - 1] + 1); }));
    check("no cookies or stored data", !(await page.context().cookies()).length && await page.evaluate(() => localStorage.length + sessionStorage.length) === 0);
    await page.context().close();

    page = await open({ viewport: { width: 1920, height: 1400 }, reducedMotion: "reduce" });
    await page.click('#nav a[href="#contact"]');
    check("Contact is marked on a tall screen", await until(page, () => document.querySelector("#nav [aria-current]")?.hash === "#contact"));
    await page.context().close();

    page = await open({ javaScriptEnabled: false, viewport: { width: 390, height: 800 } });
    const text = await page.innerText("body");
    check("works without JavaScript", await page.isVisible("#nav") && await page.isVisible("#skill-list") && !await page.isVisible("#views") && !await page.isVisible("#open-term") && ["Point of Contact", "183", "9 Certifications", "Digital Forensics in Cybersecurity", "4,032 CloudTrail events", "View Project", "Splunk Enterprise (SPL)", "ITIL 4 Foundation"].every(t => text.includes(t)));
    await page.context().close();

    /* The words people search for are in the page itself, and the lighthouse is gone */
    const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), all = ["style.css", ...fs.readdirSync(path.join(root, "js")).map(f => "js/" + f)].map(f => fs.readFileSync(path.join(root, f), "utf8")).join() + html;
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    check("structured data lists the certifications and the school", data["@type"] === "Person" && data.hasCredential.length >= 7 && !!data.alumniOf);
    check("nothing is left of the lighthouse", !/lighthouse|sea\.(js|webp)|--lamp/i.test(all) && !fs.existsSync(path.join(root, "sea.js")));
    const v = new Set([...html.matchAll(/\?v=([\d.]+)/g)].map(m => m[1]));
    check("the version number is the same everywhere", v.size === 1 && html.includes(`<meta name="version" content="${[...v][0]}">`), [...v].join());
    check("no version number or date is shown on the page", !/version|updated/i.test(text));
    /* What is simulated is written down in README.md. On the page, each project says what kind it is, once. */
    const notes = /simulated scene|illustration|decorative|not connected to|not a real|stands? for one|one dot per|if nothing happens|bring back earlier|notes and skills|click (here|to)|scroll to|drag to|pick an? |step by step|not real traffic|conceptual simulation|hypothetical (schedule|estimates|ratings|status|times|staffing|assessment)|no money was spent|here is|let's/i, first = /\b(I|my|me|we|our|you|your)\b/i;
    check("no captions about the pictures and no notes about the site", !notes.test(text) && !notes.test(all.replace(/\/\*[\s\S]*?\*\//g, "")), (text.match(notes) || all.match(notes) || [""])[0]);
    /* The same for the project pages */
    const works = { "command-center": ["Nine floor-wide performance indicators.", "183", "Synthetic"], network: ["172.20.10.0/24", "$616,000"], governance: ["Risk Assessment Matrix", "PCI DSS"], defender: ["Endpoint isolation", "Telemetry collection failure"], cloudtrail: ["4,032", "Unauthorized IAM account creation."], llmnr: ["Poisoned response", "UDP 5355"], phishing: ["Containment", "Reporting Deliverables"], forensics: ["Recovered deleted files", "10 pieces of potential forensic evidence"] };
    for (const [id] of pages) {
      const plain = await open({ to: at(id), javaScriptEnabled: false }); for (const s of await plain.locator(".more summary").all()) { await s.focus(); await plain.keyboard.press("Enter"); }
      const words = await plain.innerText("main"), source = fs.readFileSync(path.join(root, at(id), "index.html"), "utf8");
      check(`${id} can be read without JavaScript, and has no notes about the site`, works[id].every(w => words.includes(w)) && await plain.locator("main button:visible").count() === 0 && !notes.test(words) && !first.test(words) && !/\u2014/.test(source) && (words.match(/synthetic/gi) || []).length === (id === "command-center" ? 1 : 0), works[id].filter(w => !words.includes(w)).join() + " " + (words.match(notes) || words.match(first) || [""])[0] + " " + await plain.locator("main button:visible").count());
      await plain.context().close();
    }
    for (const [id] of pages) {
      const still = await open({ to: at(id), reducedMotion: "reduce" }); await still.waitForTimeout(500);
      const quiet = await still.evaluate(() => document.getAnimations().length === 0 && document.getElementById("hold").hidden && !document.querySelector(".piece, .reticle, .wait, canvas.on")), stored = await still.evaluate(() => localStorage.length + sessionStorage.length) + (await still.context().cookies()).length;
      await still.keyboard.press("Tab"); check(`${id}: no motion when asked for less, nothing stored, and a link to skip the menu`, quiet && !stored && (await still.evaluate(() => document.activeElement.textContent)).startsWith("Skip"));
      await still.context().close();
    }
    check("the cards mention no synthetic data twice, and each says its type once", !/synthetic/i.test(text) && html.split('<li class="card"').slice(1).every(x => x.split("</li>")[0].split('<p class="tag"><b>').length === 2));
  }

  /* The governance case study: its parts, and numbers that have to agree with each other */
  async function governance() {
    const page = await open({ to: at("governance") });
    check("every part of the case study is on the page", (await page.$$eval("main > section[id] h2", h => h.map(x => x.textContent))).join() === "Overview,Risk Assessment Matrix,Security Governance Structure,Regulatory Compliance Mapping,Incident Response Lifecycle,Business Continuity Workflow,Proposed Security Roadmap,Board Report,Security Policies,Role-Based Training,References,Skills,Contact", (await page.$$eval("main > section[id] h2", h => h.map(x => x.textContent))).join());
    const all = await page.evaluate(() => [...document.querySelectorAll("main > *:not(.related, .turn, #contact)")].map(e => e.textContent).join(" "));
    check("it is labeled once as a simulated case study of a fictional company with hypothetical figures", /Simulated case study/.test(await page.textContent(".sheet")) && /fictional.*All ratings, staffing, and recovery objectives are hypothetical\./.test(await page.textContent(".lead")) && all.match(/fictional|hypothetical|simulated case/gi).length === 3);
    check("it names no school, course or employer", !/WGU|Western Governors|course|grade|assessment task|university|Amazon/i.test(all));
    /* Ratings */
    const level = n => n >= 15 ? "Critical" : n >= 10 ? "High" : n >= 5 ? "Moderate" : "Low";
    const read = () => page.evaluate(() => {
      const box = document.querySelector("#risks .cells-5").getBoundingClientRect(), at = (v, size) => Math.floor(v / size * 5);
      return [...document.querySelectorAll("#risks .cells-5 b")].map((b, i) => {
        const r = b.getBoundingClientRect(), l = at(r.x + r.width / 2 - box.x, box.width) + 1, n = 5 - at(r.y + r.height / 2 - box.y, box.height);
        const cell = document.querySelectorAll("#risks .cells-5 i")[(5 - n) * 5 + l - 1].className, rate = [...document.querySelectorAll("#risks .beats li")[i].querySelectorAll(".rate b")].filter(x => x.offsetParent);
        return { score: l * n, cell, shown: rate.map(x => x.textContent).join() };
      });
    });
    const agree = L => L.length === 8 && L.every(x => x.shown === level(x.score) + " " + x.score && x.cell === { Critical: "crit", High: "high", Moderate: "mod", Low: "low" }[level(x.score)]);
    const now = await read();
    check("each risk stands in the square of its rating", agree(now), JSON.stringify(now));
    await page.click("#risk-when button:nth-child(2)"); await page.waitForTimeout(1100);
    const then = await read(), count = (L, name) => L.filter(x => level(x.score) === name).length;
    check("the risks move to their ratings after the plan", agree(then) && then.every((x, i) => x.score < now[i].score), JSON.stringify(then));
    await page.click("#risk-when button:nth-child(1)");
    check("the board report counts the same ratings", (await page.$$eval("#board .compare p", p => p.map(x => x.textContent))).join("|") === `${count(now, "Critical")} critical, ${count(now, "High")} high, ${count(now, "Moderate")} moderate|${count(then, "Moderate")} moderate, ${count(then, "Low")} low` && count(now, "Critical") === 4 && /^Four of eight/.test(await page.textContent("#board .claim")));
    await page.click("#risks .cells-5 b:nth-of-type(5)");
    check("a click on the matrix opens the risk", await page.$eval("#risks .beats li:nth-child(5)", li => li.classList.contains("on") && li.querySelector("button").getAttribute("aria-expanded") === "true"));
    const plan = await page.evaluate(() => {
      const nums = e => (e.textContent.split(",  months")[0].match(/\d+/g) || []).map(Number), q = s => [...document.querySelectorAll(s)];
      const staff = q("main .staff").map(nums), hours = t => { const [n, u] = t.trim().split(" "); return n * { min: 1 / 60, h: 1, days: 24 }[u]; };
      return {
        controls: q("main .map tbody tr").map(r => nums(r.children[1])).flat(), road: q("main .road p").map(p => (p.firstChild.textContent.match(/\d+/g) || []).map(Number)).flat(), hire: staff.reduce((s, [a, b]) => s + b - a, 0),
        aims: q("main .aims").every(a => { const [, x, y, z] = a.textContent.match(/RPO (.+), RTO (.+), MTD (.+)/); return hours(x) <= hours(y) && hours(y) < hours(z); }),
        links: q("main .refs a").every(a => a.target === "_blank" && a.rel === "noopener" && a.protocol === "https:"), refs: q("main .refs a").length
      };
    });
    const every = L => [1, 2, 3, 4, 5, 6, 7, 8].every(n => L.includes(n));
    check("every risk has a control and a place in the roadmap", every(plan.controls) && every(plan.road), JSON.stringify(plan));
    check("the staffing adds up to the seven positions in the board report", plan.hire === 7 && /seven positions/i.test(await page.textContent("#board")), plan.hire);
    check("every recovery target is shorter than the longest outage allowed", plan.aims);
    check("eight public standards are linked", plan.refs === 8 && plan.links);
    /* The response plan and the continuity plan */
    await page.click("#continuity .more summary");
    for (const [id, n] of [["response", 5], ["impact", 5]]) {
      const bad = []; for (let i = n - 1; i >= 0; i--) { await page.locator(`#${id} .beats button`).nth(i).click(); await page.waitForTimeout(60); if (await page.getAttribute(`#${id} .stage`, "data-on") !== "" + i) bad.push(i); }
      check(`the ${n} steps of the ${id} plan change its picture`, await page.locator(`#${id} .beats button`).count() === n && !bad.length, bad.join());
    }
    await page.close();
    const plain = await open({ to: at("governance"), javaScriptEnabled: false });
    check("without scripts both ratings of every risk are shown", await plain.locator("#risks .rate b:visible").count() === 16 && await plain.locator("main button:visible").count() === 0, [await plain.locator("#risks .rate b:visible").count(), await plain.locator("main button:visible").count()].join());
    await plain.close();
  }

  /* The two long pages show the main points first. The rest opens on request, and nothing is lost. */
  async function drawers() {
    const sizes = { network: [900, 6, ["Eleven VLANs with gateways on the firewalls.", "$616,000", "All risk ratings, traffic flows, schedules, and costs are illustrative."], ["172.20.220.0/27", "UDP 500, 4500", "Default deny enforced with documented rule owners.", "On-site vendor support during cutover.", "Immutable offsite backups", "RFC 1918"]], governance: [700, 7, ["Four of eight risks are rated critical.", "1 in place, 5 partial, 4 gaps", "All ratings, staffing, and recovery objectives are hypothetical."], ["Chief Information Security Officer", "Art. 39(1)(b)", "RPO 24 h, RTO 3 days, MTD 7 days", "Two-hour RTO for boarding", "Defined retention periods for all passenger data", "Cardholder data handling", "NIST SP 800-61"]] };
    for (const [id, [most, least, first, later]] of Object.entries(sizes)) {
      const page = await open({ to: at(id) }), read = () => page.innerText("main").then(x => x.replace(/\s+/g, " ")), words = () => page.evaluate(() => { const count = e => e ? e.innerText.trim().split(/\s+/).length : 0; return count(document.querySelector("main")) - count(document.getElementById("net-say")); }); /* without the line under the map, which changes by itself */
      /* The map shows its first scenario once it is in view */
      if (id === "network") { await jump(page, "#console"); await page.waitForSelector("#console.ready"); } await page.waitForTimeout(1200);
      const short = await read(), n = await words();
      check(`${id} opens with the main points in fewer than ${most} words`, n < most && first.every(w => short.includes(w)) && later.every(w => !short.includes(w)), n + " words " + later.filter(w => short.includes(w)).concat(first.filter(w => !short.includes(w))).join(" | "));
      const all = page.locator(".more summary"), count = await all.count();
      for (const s of await all.all()) { await s.focus(); await page.keyboard.press("Enter"); }
      await page.waitForTimeout(600); const long = await read();
      check(`${id}: all ${count} details open with the keyboard`, count >= least && later.every(w => long.includes(w)), later.filter(w => !long.includes(w)).join(" | "));
      check(`${id}: each button says how much is inside`, await page.$$eval(".more", all => all.map(d => { const say = d.querySelector("summary span").textContent, k = +say.match(/\d+/)[0], rows = d.querySelectorAll("tbody tr").length || d.querySelectorAll(".org h3").length || d.querySelectorAll("dl.points dt").length || d.querySelectorAll(".used li").length || d.querySelectorAll(".refs a").length || d.querySelectorAll(".beats li").length || d.querySelectorAll(".asks li").length; return rows === k ? "" : say + " but " + rows; }).join("")) === "");
      for (const s of await all.all()) await s.click();
      let left = 0; for (let i = 0; i < 20 && left !== n; i++) { await page.waitForTimeout(200); left = await words(); }
      check(`${id}: and close again`, left === n, left + " words");
      await page.evaluate(() => dispatchEvent(new Event("beforeprint"))); const paper = await page.$$eval(".more", all => all.every(d => d.open)); await page.evaluate(() => dispatchEvent(new Event("afterprint")));
      check(`${id}: everything is on the printed page`, paper && await page.$$eval(".more", all => all.every(d => !d.open)));
      await page.context().close();
    }
  }

  /* The network case study: the map, the panel beside it, and numbers that have to agree with each other */
  async function network() {
    const page = await open({ to: at("network"), reducedMotion: "reduce" }), level = n => n >= 15 ? "Critical" : n >= 10 ? "High" : n >= 5 ? "Moderate" : "Low";
    await jump(page, "#console"); await page.waitForSelector("#console.ready");
    const net = (sel, n = 0) => page.locator("main " + sel).nth(n), devices = () => page.$$eval("#net-map .node:not(.gone)", g => g.map(x => x.dataset.id)), old = () => net("#net-when button").click(), fresh = () => net("#net-when button", 1).click();
    const all = await page.evaluate(() => [...document.querySelectorAll("main > *:not(.related, .turn, #contact)")].map(e => e.textContent).join(" "));
    check("the network project is labeled as a simulated case study of a fictional company", /Simulated case study/.test(await page.textContent(".sheet")) && /fictional.*All risk ratings, traffic flows, schedules, and costs are illustrative\./.test(await page.textContent(".lead")) && all.match(/fictional|illustrative|simulated case/gi).length === 3 && /Simulated traffic flows/.test(await page.textContent("#net-side")) && /Estimated Budget/.test(await page.textContent("#budget")) && /Proposed/.test(await page.textContent("#roadmap .say")));
    check("the network project names no school, course or employer", !/WGU|Western Governors|\bcourse|\bgrade|assessment task|university|Amazon/i.test(all));

    /* Every device in both networks opens its own details */
    for (const [name, go, count] of [["modernized", fresh, 25], ["legacy", old, 15]]) {
      await go(); await page.waitForTimeout(80);
      const list = await devices(), wrong = [];
      for (const id of list) {
        await page.locator(`.node[data-id=${id}]`).click();
        const seen = await page.evaluate(() => ({ unit: document.querySelector("#net-parts .unit:not([hidden])").dataset.id, facts: [...document.querySelectorAll("#net-parts .unit:not([hidden]) dd")].filter(x => x.offsetParent).length, lit: [...document.querySelectorAll(".node.lit")].map(x => x.dataset.id).join(), pick: document.querySelector(".pick select").value }));
        if (!seen.unit.split(" ").includes(id) || seen.facts !== (name === "legacy" ? 2 : 4) || seen.lit !== id || seen.pick !== id) wrong.push(id + JSON.stringify(seen));
      }
      check(`each of the ${count} devices in the ${name} network opens its details`, list.length === count && !wrong.length, list.length + " " + wrong.slice(0, 3).join(" "));
    }
    await fresh(); await net(".pick select").selectOption("db");
    check("the component list picks a device on the map", await page.$eval(".node[data-id=db]", g => g.classList.contains("lit")) && /TCP 5432/.test(await net("#net-parts .unit:not([hidden])").textContent()));

    /* Fourteen scenarios. With reduced motion the whole path is there at once. */
    const flows = page.locator("#net-flows button"), names = await flows.allTextContents(), bad = [];
    for (const [i, go] of [fresh, old].entries()) {
      await go();
      for (let n = 0; n < names.length; n++) {
        await flows.nth(n).click(); await page.waitForTimeout(120);
        const got = await page.evaluate(cls => {
          const part = [...document.querySelectorAll(".flow-case")].find(x => !x.hidden).querySelector(cls), steps = [...part.querySelectorAll("li")], paths = [...document.querySelectorAll(".trail > path")];
          return { said: document.getElementById("net-say").textContent === part.querySelector(".outcome").textContent, lit: steps.every(x => x.classList.contains("on")), same: steps.map(x => x.classList[0]).join() === paths.map(x => x.classList[0]).join(), stops: document.querySelectorAll(".trail .stop").length === steps.filter(x => x.classList[0] === "no").length, long: paths.every(x => x.getTotalLength() > 40) };
        }, i ? ".was" : ".then");
        if (!Object.values(got).every(Boolean)) bad.push(names[n] + (i ? " legacy " : " ") + JSON.stringify(got));
      }
    }
    check("seven traffic scenarios play in both networks", names.join() === "Employee access,Remote access,Customer order,Database access,VLAN isolation,Threat detection,Failover" && !bad.length, bad.join(" | "));
    await fresh(); await flows.nth(3).click(); await page.waitForTimeout(120);
    check("allowed traffic is green, inspected traffic amber and blocked traffic red", await page.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)).stroke; return c(".trail path.ok") === "rgb(74, 222, 128)" && c(".trail path.no") === "rgb(248, 113, 113)" && getComputedStyle(document.querySelector(".net-key .look"), "::before").backgroundColor === "rgb(251, 191, 36)"; }));

    /* Changes */
    await page.locator("#net-side .views button").nth(0).click();
    check("the changes show six improvements, and six weaknesses in the legacy network", await page.locator(".swap .then:visible").count() === 6 && await page.locator(".swap .was:visible").count() === 0 && (await old(), await page.waitForTimeout(80), await page.locator(".swap .was:visible").count() === 6 && await page.locator(".swap .then:visible").count() === 0));
    const lit = () => page.$$eval(".node.lit", g => g.map(x => x.dataset.id).sort().join());
    const agree = async (sel, i, key) => await lit() === (await net(sel, i).getAttribute(key)).split(" ").sort().join();
    const marks = [];
    for (let i = 0; i < 6; i++) { await net(".swap button", i).click(); marks.push(await agree(".swap li", i, "data-old")); }
    check("each change lights up its devices", marks.every(Boolean), marks.join());

    /* Risks */
    await page.locator("#net-side .views button").nth(3).click();
    const read = () => page.evaluate(() => {
      const box = document.querySelector(".heat .cells-5").getBoundingClientRect(), cells = document.querySelectorAll(".heat .cells-5 i");
      return [...document.querySelectorAll(".heat b")].map((b, i) => {
        const q = b.getBoundingClientRect(), l = Math.floor((q.x + q.width / 2 - box.x) / box.width * 5) + 1, n = 5 - Math.floor((q.y + q.height / 2 - box.y) / box.height * 5);
        return { l, n, cell: cells[(5 - n) * 5 + l - 1].className, shown: [...document.querySelectorAll("#net-risks .beats li")[i].querySelectorAll(".rate b")].filter(x => x.offsetParent).map(x => x.textContent).join(), facts: document.querySelectorAll("#net-risks .finding")[i].textContent };
      });
    });
    const fine = (L, word) => L.length === 10 && L.every(x => x.shown === `${level(x.l * x.n)} ${x.l * x.n}` && x.cell === { Critical: "crit", High: "high", Moderate: "mod", Low: "low" }[level(x.l * x.n)] && x.facts.includes(`${word}Likelihood ${x.l}, severity ${x.n} (${x.shown})`));
    const now = await read(); await fresh(); await page.waitForTimeout(80); const then = await read();
    check("each network risk stands in the square of its rating", fine(now, "Current risk"), JSON.stringify(now.map(x => [x.l, x.n, x.shown])));
    check("the plan lowers every rating, and none stays high", fine(then, "Residual risk") && then.every((x, i) => x.l * x.n < now[i].l * now[i].n && x.l * x.n < 10), JSON.stringify(then.map(x => [x.l, x.n, x.shown])));
    check("the risks are in order of their rating", now.every((x, i) => !i || x.l * x.n <= now[i - 1].l * now[i - 1].n));
    await old(); const filter = [];
    for (let i = 0; i < 4; i++) { await page.locator("#net-levels button").nth(i).click(); filter.push((await page.locator("#net-risks .beats li:visible .rate b:visible").allTextContents()).map(t => t.split(" ")[0])); }
    check("the filter shows one rating at a time", filter[0].length === 10 && ["Critical", "High", "Moderate"].every((w, i) => filter[i + 1].length === now.filter(x => level(x.l * x.n) === w).length && filter[i + 1].every(x => x === w)) && await page.locator("#net-levels button").nth(4).isDisabled(), JSON.stringify(filter));
    await page.locator("#net-levels button").nth(0).click();
    const found = [];
    for (let i = 0; i < 10; i++) { await net("#net-risks .beats h4 button", i).click(); found.push(await agree("#net-risks .beats li", i, "data-old") && await net("#net-risks .finding", i).isVisible()); }
    check("each risk lights up its devices on the map", found.every(Boolean), found.join());
    await page.locator(".heat b").nth(3).click();
    check("a number on the heatmap opens its risk", await net("#net-risks .beats li", 3).evaluate(li => li.classList.contains("on") && li.querySelector("button").getAttribute("aria-expanded") === "true"));

    /* Zoom, move and reset */
    const scale = () => page.$eval(".world", g => { const m = new DOMMatrix(getComputedStyle(g).transform); return [m.a, m.e, m.f].map(v => +v.toFixed(2)); }), tool = name => page.locator(`[data-do=${name}]`);
    check("the map starts at full size with nothing to reset", (await scale()).join() === "1,0,0" && await tool("out").isDisabled() && await tool("reset").isDisabled());
    await tool("in").click(); await tool("in").click(); await page.waitForTimeout(100);
    const near = await scale(); check("the zoom button makes the map bigger", near[0] > 2.2, near.join());
    const box = await page.locator("#net-map").boundingBox(); await page.mouse.move(box.x + 300, box.y + 300); await page.mouse.down(); await page.mouse.move(box.x + 380, box.y + 350, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(100);
    const moved = await scale(); check("the zoomed map can be dragged", moved[1] > near[1] + 40 && moved[2] > near[2] + 20 && await page.$eval("#net-risks", p => p.classList.contains("on")), near.join() + " " + moved.join());
    await tool("reset").click(); await page.waitForTimeout(100); check("reset brings the whole map back", (await scale()).join() === "1,0,0");
    await page.mouse.move(box.x + 300, box.y + 300); const top = await page.evaluate(() => scrollY); await page.mouse.wheel(0, 60); await page.waitForTimeout(300);
    check("the mouse wheel scrolls the page and leaves the map alone", (await scale())[0] === 1 && await page.evaluate(() => scrollY) > top);
    /* Keyboard */
    await fresh(); await page.locator(".node[data-id=fw1]").focus(); await page.keyboard.press("ArrowRight"); const right = await page.evaluate(() => document.activeElement.dataset.id);
    await page.keyboard.press("ArrowDown"); const down = await page.evaluate(() => document.activeElement.dataset.id); await page.keyboard.press("Enter");
    check("the arrow keys move between devices and Enter opens one", right === "fw2" && down === "core2" && /Core switch pair/.test(await net("#net-parts .unit:not([hidden]) h4").textContent()) && await page.locator("#net-map [tabindex='0']").count() === 1, right + " " + down);
    /* Full screen */
    await tool("expand").click(); const wide = await page.evaluate(() => { const d = document.querySelector(".net-full"), c = document.getElementById("console").getBoundingClientRect(); return d.open && d.contains(document.getElementById("console")) && c.width === innerWidth && Math.round(c.height) === innerHeight; });
    await page.keyboard.press("Control+Backquote"); await page.waitForTimeout(150); const quiet = await page.locator(".drawer:visible, #drawer:visible").count() === 0;
    await page.locator(".node[data-id=siem]").click(); const inside = /TCP 6514/.test(await net("", 0).count() ? await page.textContent("#net-parts .unit:not([hidden])") : "");
    await page.keyboard.press("Escape"); await page.waitForTimeout(80);
    check("the map opens in full screen, works there, and Escape brings it back", wide && quiet && inside && await page.evaluate(() => !document.querySelector(".net-full").open && document.querySelector("#map > #console") && document.activeElement.dataset.do === "expand"));

    /* The numbers behind it */
    const facts = await page.evaluate(() => {
      const q = s => [...document.querySelectorAll("main " + s)], num = t => +t.replace(/\D/g, "");
      const range = t => { const [ip, bits] = t.split("/"), start = ip.split(".").reduce((n, x) => n * 256 + +x, 0), size = 2 ** (32 - bits); return [start, size]; };
      const nets = q("#addresses .map:not(.rules) tbody tr").map(r => ({ vlan: r.cells[0].textContent, at: range(r.cells[2].textContent), hosts: +r.cells[3].textContent }));
      const cost = q(".costs dd b").map(b => num(b.textContent)), months = q(".road li").map(li => li.textContent.match(/onths (\d+) to (\d+)/).slice(1).map(Number)), covers = q(".road li p:first-of-type").map(p => ((p.firstChild.nodeType === 3 ? p.firstChild.data : "").match(/\d+/g) || []).map(Number));
      return {
        nets: nets.length === 11 && nets.every(n => n.at[0] % n.at[1] === 0 && n.hosts === n.at[1] - 2) && nets.every((a, i) => nets.every((b, j) => i === j || a.at[0] + a.at[1] <= b.at[0] || b.at[0] + b.at[1] <= a.at[0])),
        drawn: [...document.querySelectorAll(".net-fresh .zone-name")].flatMap(t => t.textContent.match(/\d+/g)).sort().join() === nets.map(n => n.vlan).sort().join(),
        rules: q(".rules tbody tr").length === 13 && /Deny/.test(q(".rules tbody tr").at(-1).textContent), cost: cost.slice(0, 4).reduce((a, b) => a + b) + cost[4] === num(q(".sum b")[0].textContent) && cost[4] === cost.slice(0, 4).reduce((a, b) => a + b) / 10, bars: q(".costs i").every((e, i) => Math.abs(e.offsetWidth / q(".costs i")[0].offsetWidth - cost[i] / cost[0]) < .01 || !e.offsetWidth),
        plan: q("#net-risks .finding").every((f, i) => { const mine = months.filter((_, n) => covers[n].includes(i + 1)); return mine.length && f.textContent.includes(`Months ${Math.min(...mine.map(m => m[0]))} to ${Math.max(...mine.map(m => m[1]))}`); }),
        phases: months.length === 8 && months.at(-1)[1] === 15, decisions: q("#decisions tbody tr").length === 12, links: q(".refs a").length === 8 && q(".refs a").every(a => a.target === "_blank" && a.rel === "noopener" && a.protocol === "https:")
      };
    });
    check("addresses, rules, budget, roadmap and references agree", Object.values(facts).every(Boolean), JSON.stringify(facts));

    /* Fit: nothing runs off, and every name stays inside its device */
    for (const width of [320, 390, 600, 768, 1001, 1366, 1920]) {
      await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(120); const out = [];
      for (const go of [fresh, old]) { await go(); await page.waitForTimeout(60); for (let i = 0; i < 4; i++) { await page.locator("#net-side .views").first().locator("button").nth(i).click(); out.push(...await page.evaluate(() => {
        const wide = [...document.querySelectorAll("#console *")].filter(e => !e.closest("svg, .hide, .flows, .which span") && e.getBoundingClientRect().width > 1 && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map(e => "wide " + e.tagName + "." + e.className);
        const over = [...document.querySelectorAll(".node:not(.gone)")].filter(g => { const r = g.querySelector("rect").getBoundingClientRect(), t = g.lastChild.getBoundingClientRect(); return t.left < r.left || t.right > r.right || t.bottom > r.bottom; }).map(g => "name " + g.dataset.id);
        return [...wide, ...over];
      })); } }
      check(`the network map fits at ${width}px`, !out.length, [...new Set(out)].slice(0, 6).join(" | "));
    }
    await page.close();
  }
  async function network2() {
    /* With motion: the traffic moves, and the first scenario starts by itself */
    const page = await open({ to: at("network") }); await jump(page, "#console"); await page.waitForSelector("#console.ready");
    check("the first scenario plays when the map comes into view, next to the changes", await until(page, () => document.querySelector(".pulse.on")) && await page.isVisible("#net-changes") && await page.locator("#net-flows [aria-pressed=true]").textContent() === "Employee access");
    await page.locator("#net-flows button").nth(4).click(); await page.waitForTimeout(700);
    const a = await page.getAttribute(".pulse", "cx") + await page.getAttribute(".pulse", "cy"); await page.waitForTimeout(250);
    check("the traffic moves along its path", a !== await page.getAttribute(".pulse", "cx") + await page.getAttribute(".pulse", "cy"));
    const pause = await page.locator("#hold").boundingBox(), press = () => page.mouse.click(pause.x + pause.width / 2, pause.y + pause.height / 2);
    await press(); await page.waitForTimeout(100); const b = await page.getAttribute(".pulse", "cx"); await page.waitForTimeout(300);
    check("the pause button stops it", await page.getAttribute("#hold", "aria-pressed") === "true" && b === await page.getAttribute(".pulse", "cx")); await press();
    check("a blocked path ends with a stop mark before the firewall lets it through", await until(page, () => document.querySelectorAll(".trail .stop").length === 1 && document.getElementById("net-say").textContent === "Connection blocked at the firewall and logged.", null, 12000) && await page.textContent("#console > [role=status]") === "Connection blocked at the firewall and logged.");
    await page.close();
    const phone = await open({ to: at("network"), ...devices["iPhone 13"], defaultBrowserType: undefined }); await jump(phone, "#console"); await phone.waitForSelector("#console.ready");
    await phone.locator(".node[data-id=waf]").tap(); await phone.locator("#net-more").tap(); await phone.waitForTimeout(700);
    check("on a phone a tap on a device leads to its details", await phone.evaluate(() => { const r = document.querySelector("#net-parts .unit:not([hidden])").getBoundingClientRect(); return document.querySelector("#net-parts .unit:not([hidden])").dataset.id === "waf" && r.top > 0 && r.top < innerHeight; }));
    await phone.locator("#net-side .views button").nth(3).tap(); await phone.locator("#net-risks .beats h4 button").nth(1).tap(); await phone.locator("#net-risks .on .to-map").tap(); await phone.waitForTimeout(800);
    check("and a risk leads back to the map", await phone.evaluate(() => { const r = document.querySelector(".node.lit").getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }));
    await phone.locator("[data-do=expand]").tap(); await phone.waitForTimeout(700);
    check("the full-screen map fills the width of a phone", await phone.evaluate(() => { const r = document.querySelector(".node[data-id=internet] rect").getBoundingClientRect(); return r.width > innerWidth * .85; }));
    await phone.close();
    const plain = await open({ to: at("network"), javaScriptEnabled: false }); for (const s of await plain.locator(".more summary").all()) { await s.focus(); await plain.keyboard.press("Enter"); }
    check("without scripts every word of the network project can be read", await plain.locator("main .unit:visible").count() === 23 && await plain.locator("main .flow-case li:visible").count() === 36 && await plain.locator("main .finding:visible").count() === 10 && await plain.locator("#decisions tbody tr:visible").count() === 12 && await plain.locator("main button:visible").count() === 0, [await plain.locator("main .flow-case li").count(), await plain.locator("main button:visible").count()].join());
    await plain.close();
  }

  /* The resume page shows the pages and the words of this PDF. When the PDF changes, follow "Resume" in README.md, then put the new number here. */
  const pdf = "85795537174c0bbd49e9a23e9cc3d85c3309da045507c8ba58068a1ffa1bdb86";
  async function resume() {
    check("the resume page belongs to this PDF", require("crypto").createHash("sha256").update(fs.readFileSync(path.join(root, "Eduardo-Cabanillas-Resume.pdf"))).digest("hex") === pdf);
    const page = await open(), there = async () => { await page.waitForURL(url + "resume/", { timeout: 5000 }).catch(() => {}); return page.url() === url + "resume/" && await page.textContent("h1") === "Resume"; };
    let saved = 0; page.on("download", () => saved++);
    await page.click(".hero .actions a:nth-child(2)"); check("View Resume on the first screen opens the page", await there());
    const now = await page.evaluate(() => ({ title: document.title, parts: [...document.querySelectorAll("#cv-words h2")].map(h => h.textContent).join(), nine: document.querySelectorAll("#cv-words [aria-labelledby=cv-certs] li").length, on: [...document.querySelectorAll(".bar [aria-current]")].map(a => a.getAttribute("aria-label") || a.textContent).join(), nav: document.querySelectorAll("#nav a").length, contact: document.querySelector("#contact .mail").href }));
    check("the resume page is complete", now.title === "Resume | Eduardo Cabanillas" && now.parts === "Professional Summary,Technical Skills,Certifications,Technical Projects,Professional Experience,Volunteer Experience,Education,Languages" && now.nine === 9 && now.on === "View resume" && now.nav === 8 && now.contact === "mailto:eduardocabanillas0@icloud.com", JSON.stringify(now));
    const box = await page.evaluate(async () => { const all = [...document.querySelectorAll(".box img")]; await Promise.all(all.map(i => i.decode())); return { pages: all.map(i => i.naturalWidth + "x" + i.naturalHeight).join(), wide: all[0].getBoundingClientRect().width, words: document.querySelector("#cv-words").getBoundingClientRect().width, buttons: document.querySelectorAll("#main .paper button").length, links: [...document.querySelectorAll(".spot")].map(a => a.href).join() }; });
    check("only the original pages are shown, large and with the links of the PDF", box.pages === "612x792,612x792" && box.wide > 800 && box.words <= 1 && !box.buttons && box.links === "mailto:eduardocabanillas0@icloud.com,https://www.linkedin.com/in/eduardo-cabanillas-825236292/," + url, JSON.stringify(box));
    check("viewing it downloads nothing", saved === 0);
    const pages = require("child_process").execFileSync("git", ["-C", root, "ls-files", "-co", "--exclude-standard", "*.html"]).toString().trim().split("\n"), accents = pages.filter(f => /r\u00e9sum/i.test(fs.readFileSync(path.join(root, f), "utf8")));
    check("Resume has no accents on any page", pages.length > 10 && !accents.length, pages.length + " " + accents.join());
    const [file] = await Promise.all([page.waitForEvent("download"), page.click(".over a[download]")]);
    check("Download PDF on the resume page saves the PDF", file.suggestedFilename() === "Eduardo-Cabanillas-Resume.pdf" && fs.readFileSync(await file.path()).subarray(0, 4).toString() === "%PDF");
    await page.click('#nav a[href="#contact"]'); check("Contact is on the resume page itself", await until(page, () => { const t = document.querySelector("#contact h2").getBoundingClientRect().top; return t > 0 && t < innerHeight * .8; }));
    await page.click('#nav a[href="../#skills"]'); await page.waitForURL(url + "#skills"); check("the menu on the resume page leads back to the homepage", true);
    await page.goto(url); await page.click(".bar .btn.main"); check("Resume in the header opens the page", await there());
    /* The answer in the terminal is read before the resume opens */
    await page.route(/\/resume\/$/, async r => { await new Promise(go => setTimeout(go, 500)); await r.continue(); });
    for (const [from, words] of [["", "resume"], [at("cloudtrail"), "cv"], [at("network"), "open resume"]]) {
      await page.goto(url + from); await page.click("#open-term"); await page.fill("#drawer .entry input", words); await page.keyboard.press("Enter");
      const links = await page.$$eval("#drawer .out > :last-child a", a => a.map(x => x.textContent + " " + x.getAttribute("href").split("/").slice(-2).join("/") + (x.hasAttribute("download") ? " download" : "")).join());
      check(`"${words}" in the terminal ${from ? "of a project page" : "of the homepage"} opens the resume`, /^Resume resume\/,Download PDF .*Eduardo-Cabanillas-Resume\.pdf download$/.test(links) && await there(), links);
    }
    await page.context().close();
    const fresh = await open({ to: "resume/", reducedMotion: "reduce" }), out = []; await fresh.waitForTimeout(400);
    for (const width of [320, 360, 390, 480, 481, 600, 760, 761, 1000, 1024, 1140, 1366, 1920]) {
      await fresh.setViewportSize({ width, height: 800 }); await fresh.waitForTimeout(100); const bad = await fresh.evaluate(runsOff);
      if (bad.length > 1 || bad[0] > 0) out.push(width + ": " + bad.join(" "));
      const small = await fresh.$$eval(".spot", all => all.filter(a => { const r = a.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).length); if (small) out.push(width + ": small link");
      if (await fresh.$$eval(".spot", all => all.some((a, i) => all.slice(i + 1).some(b => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return Math.min(p.right, q.right) - Math.max(p.left, q.left) > .5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > .5; })))) out.push(width + ": links overlap");
    }
    check("the resume fits from 320 to 1920px", !out.length, out.slice(0, 4).join(" | "));
    await fresh.context().close();
    const plain = await open({ to: "resume/", javaScriptEnabled: false }); check("the resume works without JavaScript", await plain.isVisible(".box") && await plain.isVisible(".over a[download]")); await plain.context().close();
  }

  const groups = { resume, opening, posters, smooth, layout: () => layout([320, 390, 700, 768, 1024, 1366]), layout2: () => layout([360, 600, 760, 1121, 1300, 1920]), layout3: () => layout([520, 820, 960, 1001, 1261, 2560]), wide: () => wide([390, 768, 1366]), wide2: () => wide([320, 600, 1024, 1920]), wide3: () => wide([360, 760, 1001, 2560]), first, menu, overview, projects, gallery, routes, around, terminal, skills, phone, motion, scenes, journey, hall, marks, facts, drawers, governance, network, network2, access };
  const wanted = process.argv.slice(2);
  await Promise.all(Object.entries(groups).filter(([name]) => !wanted.length || wanted.includes(name)).map(([name, run]) => run().catch(e => check(name + " ran to the end", false, e.message.slice(0, 300)))));
  check("no browser errors or outside requests", !errors.length, errors.join(" | "));
  await browser.close();
  server.close();
  console.log(failed ? `${failed} failed` : "All passed");
  process.exitCode = failed ? 1 : 0;
})();
