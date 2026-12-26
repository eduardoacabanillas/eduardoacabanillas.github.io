/* Browser tests for the portfolio.
   Run everything: node tests/site.test.js
   Run some groups: node tests/site.test.js terminal skills */
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");

const root = path.join(__dirname, "..");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".pdf": "application/pdf" };
const server = http.createServer((req, res) => {
  const file = path.join(root, path.normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(fs.readFileSync(file));
});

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
  const open = async (options = {}) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...options });
    const page = await context.newPage();
    page.on("console", m => ["error", "warning"].includes(m.type()) && !m.text().includes("GPU stall due to ReadPixels") /* note from the test browser about screenshots */ && errors.push(m.text()));
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => r.status() >= 400 && errors.push(r.status() + " " + r.url()));
    page.on("request", r => !r.url().startsWith(url) && !r.url().startsWith("data:") && errors.push("outside request " + r.url()));
    await page.goto(url);
    return page;
  };

  /* The test browser has no graphics card, so pretend it does when a live scene is needed */
  const card = page => page.addInitScript(() => { const get = WebGLRenderingContext.prototype.getParameter; WebGLRenderingContext.prototype.getParameter = function (k) { return k === 37446 ? "card" : get.call(this, k); }; });
  const jump = (page, sel, up = 90) => page.evaluate(([sel, up]) => { scrollBy({ top: document.querySelector(sel).getBoundingClientRect().top - up, behavior: "instant" }); }, [sel, up]);
  const until = (page, f, arg, timeout = 8000) => page.waitForFunction(f, arg, { timeout }).then(() => true, () => false);

  async function layout(widths) {
    for (const width of widths) {
      const page = await open({ viewport: { width, height: 800 }, reducedMotion: "reduce" });
      await page.waitForSelector(".board .leaf", { state: "attached" }); await page.waitForSelector("#term-here .term");
      const wide = await page.evaluate(() => {
        const bad = [...document.querySelectorAll("body *")].filter(e => {
          if (e.closest(".screen, .skip, svg, .scene, .deck, details:not([open]) dl, nav:not(.open), .tips, .filter, .views, .steps, .hide")) return false;
          const r = e.getBoundingClientRect();
          return r.width && (r.right > innerWidth + 1 || r.left < -1);
        }).map(e => e.tagName + "." + e.className);
        return [document.documentElement.scrollWidth - innerWidth, ...bad.slice(0, 4)];
      });
      check(`nothing runs off the screen at ${width}px`, wide.length === 1 && wide[0] <= 0, wide.length > 1 ? wide.join(" ") : "");
      /* All nine badges load, share one size, and sit inside the case with their text */
      await page.evaluate(() => Promise.all([...document.querySelectorAll(".certs img, .wgu img")].map(i => { i.loading = "eager"; return i.decode(); })));
      const badges = await page.$$eval(".certs li", all => all.map(li => { const q = li.querySelector("img").getBoundingClientRect(), r = li.getBoundingClientRect(), t = document.createRange(); t.selectNode(li.querySelector("h3").lastChild); const h = t.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height), h.right <= r.right + 1 && h.left >= r.left - 1 && h.top >= q.bottom]; }));
      check(`nine badges of one size at ${width}px`, badges.length === 9 && new Set(badges.map(b => b[0] + "x" + b[1])).size === 1 && badges[0][0] === badges[0][1] && badges[0][0] >= 64 && badges.every(b => b[2]), badges[0].join());
      /* No two labels on the skills map may touch */
      const touch = await page.evaluate(() => {
        const all = [...document.querySelectorAll(".board button")].filter(b => b.offsetParent).map(b => [b.textContent, b.getBoundingClientRect()]), bad = [];
        all.forEach(([a, r], i) => all.slice(i + 1).forEach(([b, q]) => { if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) bad.push(a + " / " + b); }));
        return [all.length, ...bad];
      });
      check(`skills map labels don't touch at ${width}px`, touch.length === 1 && touch[0] > 3, touch.slice(0, 4).join(", "));
      await page.context().close();
    }
  }

  async function first() {
    for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080], [1280, 720], [1100, 768]]) {
      const page = await open({ viewport: { width, height } });
      const low = await page.evaluate(() => Math.max(...[...document.querySelectorAll("h1, .summary, .hero .actions, .proof")].map(e => e.getBoundingClientRect().bottom)));
      check(`name, buttons and qualifications fit the first screen at ${width}x${height}`, low <= height, Math.round(low));
      await page.context().close();
    }
    const page = await open({ viewport: { width: 390, height: 844 } });
    check("both main buttons fit the first screen on a phone", await page.$$eval(".hero .actions .btn", b => b.length === 2 && b.every(x => x.getBoundingClientRect().bottom < innerHeight)));
    await page.context().close();
  }

  async function menu() {
    const page = await open();
    await page.waitForSelector("#skillbox.ready", { state: "attached" });
    for (const id of ["projects", "skills", "experience", "certifications", "education", "contact", "home"]) {
      await page.click(`#nav a[href="#${id}"]`);
      const there = await until(page, id => {
        const top = (id === "home" ? document.getElementById(id) : document.querySelector(`#${id} h2`)).getBoundingClientRect().top;
        return document.querySelector("#nav [aria-current]")?.hash === "#" + id && top > -20 && top < innerHeight * .5;
      }, id);
      check(`menu link ${id} goes there and is marked`, there);
    }
    for (const place of [".bar", ".hero", "#contact"]) {
      const [file] = await Promise.all([page.waitForEvent("download"), page.click(`${place} a[download]`)]);
      check(`résumé download from ${place}`, fs.readFileSync(await file.path()).subarray(0, 4).toString() === "%PDF", file.suggestedFilename());
    }
    const dead = await page.$$eval('a[href^="#"]', a => a.filter(x => !document.getElementById(x.hash.slice(1))).map(x => x.hash));
    check("links inside the page", !dead.length, dead.join());
    const out = await page.$$eval('a[href^="http"], #view-full', a => a.filter(x => x.target !== "_blank" || !x.rel.includes("noopener") || x.getAttribute("aria-describedby") !== "new-tab").map(x => x.href));
    check("outside links open in a new tab and say so", !out.length, out.join());
    const verify = await page.$$eval(".certs a", a => a.map(x => x.href));
    check("seven different Verify links", verify.length === 7 && new Set(verify).size === 7 && verify.every(v => /^https:\/\/cp\.certmetrics\.com\/comptia\/en\/public\/verify\/credential\//i.test(v)));
    const say = await page.evaluate(() => ({ cells: document.querySelectorAll("#cells i").length, tests: +document.querySelector(".tests b").textContent, certs: document.querySelectorAll(".certs li").length, proof: document.querySelector(".proof").textContent, cards: document.querySelectorAll(".matrix tbody tr").length }));
    check("the numbers on the first screen match the page", say.cells === 183 && [183, 0].includes(say.tests) && say.certs === 9 && /Nine certifications/.test(say.proof) && /183/.test(say.proof), JSON.stringify(say));
    const art = await page.$$eval(".certs img, .wgu img", i => i.map(x => x.getAttribute("src")));
    check("each badge has its own file, stored with the site", new Set(art).size === 10 && art.every(a => /^badges\/[a-z0-9-]+\.(webp|svg)$/.test(a)));
    check("only the seven CompTIA badges link to a record", await page.$$eval(".certs li", l => l.map(x => !!x.querySelector("a")).join()) === "true,true,true,true,true,true,true,false,false");
    await page.context().close();
  }

  async function projects() {
    const page = await open(), buttons = page.locator("#views button"), seen = new Set();
    await page.locator("#screen").scrollIntoViewIfNeeded();
    for (let i = 0; i < 6; i++) {
      await buttons.nth(i).click();
      await page.waitForTimeout(950);
      const v = await page.evaluate(() => {
        const s = document.getElementById("screen").getBoundingClientRect(), img = document.querySelector("#screen img:not([hidden])"), r = img.getBoundingClientRect();
        return { full: r.left <= s.left + 2 && r.right >= s.right - 2 && r.top <= s.top + 2 && r.bottom >= s.bottom - 2, loaded: img.naturalWidth > 1900, link: document.getElementById("view-full").getAttribute("href") === img.getAttribute("src"), note: document.getElementById("view-note").textContent, on: document.querySelectorAll("#views [aria-pressed=true]").length };
      });
      seen.add(v.note);
      check(`screenshot view ${i + 1} fills its frame`, v.full && v.loaded && v.link && v.on === 1, JSON.stringify(v));
    }
    check("each view has its own note", seen.size === 6);
    for (const [i, text] of [[1, "Compromised"], [2, "S3"], [3, "Persistence"], [0, "All 4,032"]]) {
      await page.click(`#steps button:nth-child(${i + 1})`);
      check(`CloudTrail step ${i + 1}`, (await page.textContent("#answer")).includes(text));
    }
    for (const summary of await page.$$("details summary")) { await summary.focus(); await page.keyboard.press("Enter"); }
    check("every detail section opens from the keyboard", await page.$$eval("details", d => d.length === 6 && d.every(x => x.open)));
    await page.context().close();
  }

  async function terminal() {
    const page = await open(), box = "#drawer .entry input", last = () => page.$eval("#drawer .out", o => (o.lastElementChild?.textContent || "").replace(/\s+/g, " "));
    const type = async text => { await page.fill(box, ""); await page.type(box, text); await page.keyboard.press("Enter"); return last(); };
    await page.click("#open-term"); await page.waitForSelector("#drawer:not([hidden])");
    check("the terminal opens ready to type", await page.evaluate(() => document.activeElement.closest("#drawer") && document.activeElement.tagName === "INPUT"));
    const names = ["help", "whoami", "about", "skills", "projects", "experience", "education", "certs", "resume", "contact", "github", "linkedin", "clear"];
    const help = await type("help");
    check("help lists every command", names.every(n => help.includes(n)));
    for (const [command, ...words] of [["whoami", "Eduardo Cabanillas", "Technical problem solver."], ["about", "Amazon Air", "English and Spanish"], ["skills", "Networking", "Cloud", "Identity and access"], ["skills networking", "Wireshark", "Nmap"], ["skills splunk", "Security operations"], ["projects", "Sortation Operations Command Center", "Academic project"], ["experience", "Point of Contact", "Sep 2025", "Operations at Amazon Air"], ["education", "Western Governors University", "Bachelor of Science", "starts January 2027"], ["certs", "CompTIA Security+", "ITIL 4 Foundation", "PeopleCert", "Verify"], ["contact", "eduardocabanillas0@icloud.com", "linkedin.com"]]) {
      const answer = await type(command);
      check(`command "${command}"`, words.every(w => answer.includes(w)), words.every(w => answer.includes(w)) ? "" : answer.slice(0, 200));
    }
    for (const [i, id] of ["command-center", "defender", "cloudtrail", "llmnr", "phishing", "forensics"].entries()) {
      const answer = await type("projects " + (i + 1));
      check(`"projects ${i + 1}" answers and moves the page to it`, answer.length > 120 && await until(page, id => { const t = document.getElementById(id).getBoundingClientRect().top; return t > 0 && t < innerHeight * .4; }, id));
    }
    const [file] = await Promise.all([page.waitForEvent("download"), type("resume")]);
    check('command "resume" downloads the résumé', file.suggestedFilename() === "Eduardo-Cabanillas-Resume.pdf");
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
    check("the terminal in the overview starts with the command list, and that stays out of the history", (await page.textContent("#term-here .out")).includes("List every command") && await page.evaluate(() => document.activeElement.closest("#term-here") === null));
    await page.locator("#term-here input").fill("education"); await page.keyboard.press("Enter");
    check("the terminal in the overview answers in place", (await page.textContent("#term-here .out")).includes("Master of Science"));
    await page.context().close();
  }

  async function skills() {
    const page = await open();
    await page.waitForSelector("#skillbox.ready", { state: "attached" });
    await jump(page, ".board", 100); await page.waitForTimeout(1800);
    const same = await page.evaluate(() => ({ list: document.querySelectorAll("#skill-list ul li").length, map: document.querySelectorAll(".board .leaf").length, areas: document.querySelectorAll(".board .hub").length }));
    check("the map shows every skill from the list", same.list === same.map && same.areas === 8, JSON.stringify(same));
    const leaf = name => page.locator(".board .leaf", { hasText: name });
    await leaf("Autopsy").hover();
    check("pointing at a skill explains it", await page.isVisible("#skill-card") && (await page.textContent("#skill-card")).includes("Windows forensics"));
    await page.mouse.move(5, 300); await page.waitForTimeout(500);
    check("and the card goes away", await page.isHidden("#skill-card"));
    await leaf("Playwright").click(); await page.mouse.move(5, 300); await page.waitForTimeout(400);
    check("a click keeps the card open", (await page.textContent("#skill-card")).includes("Command Center") && await page.isVisible("#skill-card"));
    await page.click("#skill-card a");
    check("its link goes to the project", await until(page, () => { const t = document.getElementById("command-center").getBoundingClientRect().top; return t > 0 && t < 300; }));
    await jump(page, ".filter", 100); await page.click(".filter button:nth-child(3)");
    check("the filter singles out one area", await page.$$eval(".board button:not(.dim)", b => b.map(x => x.textContent).join()).then(t => t.startsWith("Networking") && t.includes("Nmap") && !t.includes("Splunk")));
    await page.click(".filter button:nth-child(1)");
    await page.focus(".board button[tabindex='0']"); const from = await page.evaluate(() => document.activeElement.textContent);
    await page.keyboard.press("ArrowRight");
    check("arrow keys move between skills and show the card", await page.evaluate(from => document.activeElement.closest(".board") && document.activeElement.textContent !== from && !document.getElementById("skill-card").hidden, from));
    await page.keyboard.press("Escape");
    check("Escape closes the card", await page.isHidden("#skill-card"));
    check("the map is one Tab stop", await page.$$eval(".board button[tabindex='0']", b => b.length) === 1);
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
    for (const id of ["contact", "experience", "skills"]) {
      await page.tap("#menu"); await page.tap(`#nav a[href="#${id}"]`);
      const there = await until(page, id => { const t = document.querySelector(`#${id} h2`).getBoundingClientRect().top; return t > 50 && t < innerHeight * .4; }, id);
      await page.waitForTimeout(500);
      check(`menu link ${id} lands on its heading and closes the menu`, there && !await page.isVisible("#nav") && await page.$eval(`#${id} h2`, h => h.getBoundingClientRect().top > 50 && h.getBoundingClientRect().top < innerHeight * .4));
    }
    await page.tap(".filter button:nth-child(5)");
    check("the phone map shows one area at a time", await page.$$eval(".board button", b => b.filter(x => x.offsetParent).map(x => x.textContent)).then(t => t[0] === "Endpoint security" && t.length === 5));
    await page.tap(".board .leaf:not([hidden])");
    check("a tap explains a skill", await page.isVisible("#skill-card"));
    const small = await page.$$eval("a, button, summary", all => all.filter(x => x.offsetParent && !x.closest(".skip")).map(x => [x.textContent.trim().slice(0, 24) || x.ariaLabel, Math.round(x.getBoundingClientRect().height)]).filter(x => x[1] < 24));
    check("every tap target is at least 24px tall", !small.length, JSON.stringify(small));
    await page.tap("#open-term"); await page.waitForSelector("#drawer:not([hidden])");
    check("on a phone the terminal waits for a tap before showing the keyboard", await page.evaluate(() => document.activeElement.tagName !== "INPUT"));
    await page.tap('#drawer .tips [data-run="projects"]');
    check("suggested commands work with a tap", (await page.textContent("#drawer .out")).includes("Windows Digital Forensics"));
    await page.context().close();
  }

  async function motion() {
    const page = await open();
    await page.waitForSelector("#hold:not([hidden])");
    const top = f => page.evaluate(f => { const r = document.querySelector(".space").getBoundingClientRect(); scrollBy({ top: r.top - innerHeight * f, behavior: "instant" }); }, f);
    await top(1.2); await page.waitForTimeout(200); await top(.7); await page.waitForTimeout(250);
    check("the dashboard floats in pieces on the way in", await page.evaluate(() => document.querySelectorAll(".piece").length === 7 && !document.getElementById("deck").matches(".flat")));
    await top(.1); await page.waitForTimeout(1300);
    check("the dashboard is flat and readable once in view", await page.$eval("#deck", d => d.matches(".flat") && getComputedStyle(d).transform === "none" && getComputedStyle(d.querySelector("img")).filter === "none"));
    await page.locator(".seq").scrollIntoViewIfNeeded(); await page.waitForTimeout(2200);
    const running = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && a.animationName).length);
    const before = await running();
    await page.evaluate(() => document.getElementById("hold").click());
    const picture = () => page.$eval("#events", c => c.toDataURL());
    await page.locator("#events").scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    const a = await picture(); await page.waitForTimeout(300);
    check("Pause motion stops everything that moves by itself", before > 0 && await running() === 0 && a === await picture() && await page.getAttribute("#hold", "aria-pressed") === "true", before + " were moving");
    await page.click("#steps button:nth-child(4)"); await page.waitForTimeout(200);
    check("the log steps still work while paused", a !== await picture());
    check("without a graphics card the still picture stays", await page.evaluate(() => !document.getElementById("airfield").matches(".on") && document.querySelector(".hero .vista img").naturalWidth > 0));
    await page.context().close();
  }

  async function airfield() {
    const context = await browser.newContext({ viewport: { width: 820, height: 560 } });
    const page = await context.newPage();
    page.on("pageerror", e => errors.push(e.message));
    /* Keep the direction of the camera that is sent to the graphics card, to compare before and after a drag */
    await page.addInitScript(() => { const name = new WeakMap(), P = WebGLRenderingContext.prototype, u = P.uniform1f, find = P.getUniformLocation; P.getUniformLocation = function (p, n) { const at = find.call(this, p, n); if (at) name.set(at, n); return at; }; P.uniform1f = function (at, v) { if (at && name.get(at) === "yaw") window.turn = v; return u.call(this, at, v); }; });
    await card(page); await page.goto(url);
    check("with a graphics card the live airfield takes over", await page.waitForSelector("#airfield.on", { timeout: 15000 }).then(() => true, () => false));
    await page.waitForFunction(() => window.turn !== undefined);
    const spot = await page.evaluate(() => { const r = document.getElementById("airfield-box").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), was = await page.evaluate(() => turn);
    await page.mouse.move(...spot); await page.mouse.down(); await page.mouse.move(spot[0] - 120, spot[1], { steps: 4 }); await page.waitForTimeout(250);
    const now = await page.evaluate(() => turn); await page.mouse.up();
    check("the view turns when you drag it, but not too far", Math.abs(now - was) > .05 && Math.abs(now) < .35, (now - was).toFixed(2) + " radians");
    /* Count draw calls, to see that the page only draws what is on the screen */
    await page.evaluate(() => { window.draws = 0; const d = WebGLRenderingContext.prototype.drawArrays; WebGLRenderingContext.prototype.drawArrays = function (...a) { draws++; return d.apply(this, a); }; });
    await page.waitForTimeout(700);
    const busy = await page.evaluate(() => draws);
    await page.evaluate(() => scrollTo({ top: document.getElementById("experience").offsetTop, behavior: "instant" })); await page.waitForTimeout(700);
    const away = await page.evaluate(() => { const n = draws; draws = 0; return n; }); await page.waitForTimeout(500);
    check("the airfield stops drawing when it is off the screen", busy > 0 && await page.evaluate(() => draws) === 0, `${busy} then ${await page.evaluate(() => draws)}`);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(500);
    await page.evaluate(() => document.getElementById("hold").click()); await page.waitForTimeout(300);
    await page.evaluate(() => { draws = 0; }); await page.waitForTimeout(400);
    check("the pause button stops the airfield", await page.evaluate(() => draws) === 0);
    check("the page says the scene is simulated", (await page.textContent(".hero .sim")) === "Simulated scene" && await page.isVisible(".hero .sim"));
    await context.close();
    /* A browser that can't do WebGL at all */
    const none = await browser.newContext({ viewport: { width: 1366, height: 768 } }), bare = await none.newPage();
    bare.on("pageerror", e => errors.push(e.message));
    await bare.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k.includes("webgl") ? null : get.call(this, k, ...a); }; });
    await bare.goto(url); await bare.waitForTimeout(1500);
    check("without WebGL the still picture stays and nothing breaks", await bare.evaluate(() => !document.querySelector("canvas.on") && document.querySelector(".hero .vista img").naturalWidth > 0 && !!document.querySelector(".board .leaf")));
    await none.close();
  }

  async function sound() {
    const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => { window.made = 0; const Real = AudioContext; window.AudioContext = class extends Real { constructor() { super(); made++; window.audio = this; } }; });
    await page.goto(url); await page.waitForTimeout(500);
    await page.click(".hero .summary"); await page.click("#open-term"); await page.keyboard.press("Escape");
    check("no sound until the visitor asks for it", await page.evaluate(() => made === 0) && await page.getAttribute("#sound", "aria-pressed") === "false");
    await page.click("#sound");
    check("the sound button turns it on", await until(page, () => window.audio?.state === "running") && await page.getAttribute("#sound", "aria-pressed") === "true");
    await page.click("#sound");
    check("and off again", await until(page, () => audio.state === "suspended") && await page.getAttribute("#sound", "aria-pressed") === "false");
    await page.hover(".hero .btn.main"); await page.waitForTimeout(400);
    const box = await page.evaluate(() => { const r = document.querySelector(".reticle"), b = document.querySelector(".hero .btn.main").getBoundingClientRect(), q = r.getBoundingClientRect(); return { on: r.matches(".on"), fits: Math.abs(q.left - b.left + 5) < 2 && Math.abs(q.width - b.width - 10) < 2, clicks: getComputedStyle(r).pointerEvents, cursor: getComputedStyle(document.body).cursor }; });
    check("corner marks lock on to a button without catching clicks or hiding the pointer", box.on && box.fits && box.clicks === "none" && box.cursor === "auto", JSON.stringify(box));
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
    check("works without JavaScript", await page.isVisible("#nav") && await page.isVisible("#skill-list") && !await page.isVisible("#views") && !await page.isVisible("#open-term") && ["Point of Contact", "183", "Nine certifications", "Splunk Enterprise (SPL)", "ITIL 4 Foundation"].every(t => text.includes(t)));
    await page.context().close();

    /* The words people search for are in the page itself, and the lighthouse is gone */
    const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), all = ["style.css", ...fs.readdirSync(path.join(root, "js")).map(f => "js/" + f)].map(f => fs.readFileSync(path.join(root, f), "utf8")).join() + html;
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    check("structured data lists the certifications and the school", data["@type"] === "Person" && data.hasCredential.length >= 7 && !!data.alumniOf);
    check("nothing is left of the lighthouse", !/lighthouse|sea\.(js|webp)|--lamp/i.test(all) && !fs.existsSync(path.join(root, "sea.js")));
    const v = new Set([...html.matchAll(/\?v=([\d.]+)/g)].map(m => m[1]));
    check("the version number is the same everywhere", v.size === 1 && html.includes(`Version ${[...v][0]},`), [...v].join());
  }

  const groups = { layout: () => Promise.all([layout([320, 390, 700, 768, 1024, 1366]), layout([360, 600, 760, 1121, 1300, 1920]), layout([520, 820, 960, 1001, 1261, 2560])]), first, menu, projects, terminal, skills, phone, motion, airfield, sound, access };
  const wanted = process.argv.slice(2);
  await Promise.all(Object.entries(groups).filter(([name]) => !wanted.length || wanted.includes(name)).map(([name, run]) => run().catch(e => check(name + " ran to the end", false, e.message.slice(0, 300)))));
  check("no browser errors or outside requests", !errors.length, errors.join(" | "));
  await browser.close();
  server.close();
  console.log(failed ? `${failed} failed` : "All passed");
  process.exitCode = failed ? 1 : 0;
})();
