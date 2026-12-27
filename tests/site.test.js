/* Browser tests for the portfolio.
   Run everything: node tests/site.test.js
   Run some groups: node tests/site.test.js terminal skills */
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");

const root = path.join(__dirname, "..");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".pdf": "application/pdf" };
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
      await page.waitForSelector(".board .hub", { state: "attached" }); await page.waitForSelector("#term-here .term");
      const wide = await page.evaluate(() => {
        const bad = [...document.querySelectorAll("body *")].filter(e => {
          if (e.closest(".screen, .skip, svg, .scene, .stage, #events, .deck, details:not([open]) dl, nav:not(.open), .tips, .filter, .views, .steps, .hide")) return false;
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
      /* No two areas on the skills map may touch, and no two labels on a case picture */
      const touch = await page.evaluate(() => {
        const all = [...document.querySelectorAll(".board .hub, .shot span")].filter(b => b.offsetParent).map(b => [b.textContent, b.getBoundingClientRect()]), bad = [];
        all.forEach(([a, r], i) => all.slice(i + 1).forEach(([b, q]) => { if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) bad.push(a + " / " + b); }));
        return [all.length, ...bad];
      });
      check(`labels on the skills map and the case pictures don't touch at ${width}px`, touch.length === 1 && touch[0] === 14, touch.slice(0, 4).join(", "));
      /* Labels on the case pictures stay inside the window */
      const cut = await page.$$eval(".shot span", all => all.filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }).map(e => e.textContent));
      check(`labels on the case pictures are not cut off at ${width}px`, !cut.length, cut.join());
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
    const say = await page.evaluate(() => ({ cells: document.querySelectorAll("#cells i").length, tests: +document.querySelector(".tests b").textContent, certs: document.querySelectorAll(".certs li").length, proof: document.querySelector(".proof").textContent, tally: [...document.querySelectorAll(".tally b")].map(b => b.textContent).join(), dots: [...document.querySelectorAll(".access li")].map(l => l.querySelectorAll(".dots i").length === +l.querySelector("b").textContent).join() }));
    check("the numbers match everywhere on the page", say.cells === 183 && say.certs === 9 && /9 certifications/.test(say.proof) && say.tally === "183,4,032,10,9,100+" && say.dots === "true,true,true", JSON.stringify(say));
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
    for (const [i, text] of [[1, "IAM account the attacker"], [2, "S3 objects"], [3, "get back in"], [0, "full dataset"]]) {
      await page.click(`#steps button:nth-child(${i + 1})`);
      check(`CloudTrail step ${i + 1}`, (await page.textContent("#answer")).includes(text));
    }
    for (const summary of await page.$$("details summary")) { await summary.focus(); await page.keyboard.press("Enter"); }
    check("every detail section opens from the keyboard", await page.$$eval("details", d => d.length === 8 && d.every(x => x.open)));
    /* The filter */
    const shown = () => page.$$eval("#projects article", a => a.filter(x => x.offsetParent).map(x => x.id).join());
    for (const [kind, ids] of [["independent", "command-center"], ["simulated", "network,governance"], ["guided", "defender"], ["lab", "cloudtrail,llmnr"], ["academic", "phishing,forensics"]]) {
      await page.click(`#kinds [data-show="${kind}"]`);
      const say = await page.textContent("#kinds-say"), n = ids.split(",").length;
      check(`the filter "${kind}" shows the right projects and says how many`, await shown() === ids && say.startsWith(n + " "), await shown() + " / " + say);
    }
    check("the filter names match the labels in the text", await page.$$eval("#projects article", a => a.every(x => x.querySelector(".tag b").textContent.toLowerCase().startsWith({ independent: "independent", simulated: "simulated case study", guided: "guided", lab: "hands-on lab", academic: "academic" }[x.dataset.kind]))));
    await page.click('#skill-panel a[href="#command-center"], .tally a[href="#command-center"]');
    check("a link to a hidden project brings it back", await page.isVisible("#command-center") && (await shown()).split(",").length === 8);
    /* The steps of each case change its picture, and only the picked one is open */
    for (const id of ["defender", "llmnr", "phishing", "forensics"]) {
      const steps = page.locator(`#${id} .beats button`), n = await steps.count(), bad = [];
      for (let i = n - 1; i >= 0; i--) {
        await steps.nth(i).click(); await page.waitForTimeout(450);
        const now = await page.$eval(`#${id}`, a => [a.querySelector(".stage").dataset.on, [...a.querySelectorAll(".beats p")].map(p => p.checkVisibility({ visibilityProperty: true }) && p.getBoundingClientRect().height > 10 ? 1 : 0).join("")]);
        const want = id === "forensics" ? "" : id === "phishing" ? "1".repeat(n) : "0".repeat(i) + "1" + "0".repeat(n - i - 1);
        if (now[0] !== "" + i || now[1] !== want) bad.push(i + ":" + now);
      }
      check(`the ${n} steps of ${id} work`, n >= 4 && !bad.length && await page.$eval(`#${id} .shot img`, async i => { await i.decode(); return i.naturalWidth > 1000; }), bad.join(" "));
    }
    /* The fingerprint is a real SHA-256, checked here against the one Node works out */
    const bits = () => page.$$eval(".bits i", b => b.map(x => x.className).join()), input = page.locator("#seal input"), text = await input.inputValue();
    const real = t => [...require("crypto").createHash("sha256").update(t).digest()].flatMap(b => [...b.toString(2).padStart(8, "0")]);
    check("the fingerprint is the real SHA-256 of the sample event", await bits() === real(text).map(b => b === "1" ? "one" : "").join());
    await input.fill(text + "!"); await page.waitForTimeout(150);
    const a = real(text), b = real(text + "!"), changed = a.filter((x, i) => x !== b[i]).length;
    check("changing the event is caught, with the right number of changed bits", (await page.textContent("#seal .verdict")).includes(`${changed} of 256`) && await page.$$eval(".bits .new", x => x.length) === changed, changed + " bits");
    await page.click("#seal button"); await page.waitForTimeout(150);
    check("the sample event can be restored", await input.inputValue() === text && (await page.textContent("#seal [role=status]")).includes("matches") && await page.isHidden("#seal button"));
    await page.context().close();
  }

  async function terminal() {
    const page = await open(), box = "#drawer .entry input", last = () => page.$eval("#drawer .out", o => (o.lastElementChild?.textContent || "").replace(/\s+/g, " "));
    const type = async text => { await page.fill(box, ""); await page.type(box, text); await page.keyboard.press("Enter"); return last(); };
    await page.click("#open-term"); await page.waitForSelector("#drawer:not([hidden])");
    check("the terminal opens ready to type", await page.evaluate(() => document.activeElement.closest("#drawer") && document.activeElement.tagName === "INPUT"));
    const names = ["help", "whoami", "about", "skills", "projects", "experience", "education", "certs", "resume", "contact", "github", "linkedin", "clear"];
    const help = await type("help");
    check("help lists every command", names.slice(1).every(n => help.includes(n)));
    for (const [command, ...words] of [["whoami", "Eduardo Cabanillas", "IT Support & Cybersecurity"], ["about", "Amazon Air", "English and Spanish"], ["skills", "Networking", "Cloud", "Identity and access"], ["skills networking", "Wireshark", "Nmap"], ["skills splunk", "Security operations"], ["projects", "Sortation Operations Command Center", "Academic project"], ["experience", "Point of Contact", "Sep 2025", "Amazon Air", "100+ aircraft departures"], ["education", "Western Governors University", "Bachelor of Science", "November 24, 2026", "NSA Validated PoS and NSA CAE", "Python for IT Automation", "Starts January 2027"], ["certs", "CompTIA Security+", "ITIL 4 Foundation", "PeopleCert", "Verify"], ["contact", "eduardocabanillas0@icloud.com", "linkedin.com"]]) {
      const answer = await type(command);
      check(`command "${command}"`, words.every(w => answer.includes(w)), words.every(w => answer.includes(w)) ? "" : answer.slice(0, 200));
    }
    for (const [i, id] of ["command-center", "network", "governance", "defender", "cloudtrail", "llmnr", "phishing", "forensics"].entries()) {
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
    check("the terminal in the overview starts with the command list, and that stays out of the history", (await page.textContent("#term-here .out")).includes("Download résumé (PDF)") && await page.evaluate(() => document.activeElement.closest("#term-here") === null));
    await page.locator("#term-here input").fill("education"); await page.keyboard.press("Enter");
    check("the terminal in the overview answers in place", (await page.textContent("#term-here .out")).includes("Master of Science"));
    await page.context().close();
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
    await page.click('.rack a[href="#forensics"]');
    check("a skill links to the project it was used in", await until(page, () => { const t = document.getElementById("forensics").getBoundingClientRect().top; return t > -20 && t < 300; }));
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
    await page.tap(".hub:nth-of-type(4)");
    check("a tap on an area opens its skills", (await page.$$eval(".rack b", b => b.map(x => x.textContent).join())).includes("Endpoint isolation"));
    await jump(page, "#phishing .stage", 100); const x = () => page.$eval("#phishing .shot", e => e.getBoundingClientRect().left);
    const was = await x(); await page.tap("#phishing .beats li:nth-child(4) button"); await page.waitForTimeout(900);
    check("on a phone the wide picture moves to the picked stage", was - await x() > 100, Math.round(was - await x()) + "px");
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
    await jump(page, "#llmnr .stage"); await page.waitForTimeout(600);
    const running = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && a.animationName).length);
    const before = await running();
    await page.evaluate(() => document.getElementById("hold").click());
    const picture = () => page.$eval("#events", c => c.toDataURL());
    await page.locator("#events").scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    const a = await picture(); await page.waitForTimeout(300);
    check("Pause motion stops everything that moves by itself", before > 0 && await running() === 0 && a === await picture() && await page.getAttribute("#hold", "aria-pressed") === "true", before + " were moving");
    await page.click("#steps button:nth-child(4)"); await page.waitForTimeout(200);
    check("the log steps still work while paused", a !== await picture());
    /* The counts in the overview: they take turns, stop when someone points at one, and hold still while paused */
    const line = () => page.$$eval(".tally li", l => l.findIndex(x => x.matches(".on"))), dots = () => page.$eval("#marks", c => c.toDataURL());
    await jump(page, "#overview"); await page.waitForTimeout(400);
    const held = await line(), one = await dots(); await page.waitForTimeout(5200);
    check("the counts hold still while paused", held === await line() && one === await dots());
    await page.hover(".tally li:nth-child(2) a"); await page.waitForTimeout(300);
    check("pointing at a count shows it, even while paused", await line() === 1 && one !== await dots());
    check("without a graphics card the still picture stays", await page.evaluate(() => !document.getElementById("opscenter").matches(".on") && document.querySelector(".room img").naturalWidth > 0));
    await page.context().close();
  }

  async function scenes() {
    const context = await browser.newContext({ viewport: { width: 820, height: 560 } });
    const page = await context.newPage();
    page.on("pageerror", e => errors.push(e.message));
    /* Keep the direction of the camera that is sent to the graphics card, to compare before and after a drag */
    await page.addInitScript(() => { const name = new WeakMap(), P = WebGLRenderingContext.prototype, u = P.uniform1f, find = P.getUniformLocation; P.getUniformLocation = function (p, n) { const at = find.call(this, p, n); if (at) name.set(at, n); return at; }; P.uniform1f = function (at, v) { if (at && name.get(at) === "yaw") window.turn = v; return u.call(this, at, v); };
      window.draws = {}; const d = P.drawArrays; P.drawArrays = function (...a) { draws[this.canvas.id] = (draws[this.canvas.id] || 0) + 1; return d.apply(this, a); }; });
    await card(page); await page.goto(url);
    const on = id => page.waitForSelector(`#${id}.on`, { timeout: 15000 }).then(() => true, () => false);
    const count = async (id, wait = 500) => { await page.evaluate(() => { window.draws = {}; }); await page.waitForTimeout(wait); return page.evaluate(id => draws[id] || 0, id); };
    check("with a graphics card the live operations center takes over", await on("opscenter"));
    check("the airfield does not load until the visitor gets close to it", await page.evaluate(() => !performance.getEntriesByType("resource").some(r => /airfield\.js/.test(r.name))));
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
    /* A browser that can't do WebGL at all */
    const none = await browser.newContext({ viewport: { width: 1366, height: 768 } }), bare = await none.newPage();
    bare.on("pageerror", e => errors.push(e.message));
    await bare.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k.includes("webgl") ? null : get.call(this, k, ...a); }; });
    await bare.goto(url); await bare.waitForTimeout(1500);
    check("without WebGL the still picture stays and nothing breaks", await bare.evaluate(() => !document.querySelector("canvas.on") && document.querySelector(".room img").naturalWidth > 0 && !!document.querySelector(".board .hub")));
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

  /* The facts that have to be word for word, the monogram, and the controls in the header */
  async function facts() {
    const page = await open(), clean = s => s.replace(/\s+/g, " ").trim();
    const hero = clean(await page.innerText(".intro"));
    const lines = ["Eduardo Cabanillas", "IT Support & Cybersecurity", "B.S. in Cybersecurity and Information Assurance", "Western Governors University · November 2026", "9 certifications, including A+, Network+, Security+, CySA+ and PenTest+.", "Cybersecurity graduate with hands-on experience in hardware troubleshooting, networked devices, security monitoring, and incident response. Currently supporting technical operations at Amazon Air and pursuing opportunities in IT support and cybersecurity.", "Explore My Projects", "Download Résumé", "GitHub", "LinkedIn"];
    check("the first screen says exactly what it should, in order", lines.every((l, i) => hero.indexOf(l) >= 0 && (!i || hero.indexOf(l) > hero.indexOf(lines[i - 1]))), lines.filter(l => !hero.includes(l)).join(" | "));
    check("tab title", await page.title() === "Eduardo Cabanillas | IT & Cybersecurity");
    check("shared links use the same title", await page.getAttribute('meta[property="og:title"]', "content") === "Eduardo Cabanillas | IT & Cybersecurity");
    const icons = await page.$$eval('link[rel="icon"], link[rel="apple-touch-icon"]', l => Promise.all(l.map(async x => { const i = new Image(); i.src = x.href; await i.decode(); return [i.naturalWidth, x.sizes.value]; })));
    check("tab icons load in the sizes they claim", icons.length === 4 && icons[0][0] === 16 && icons[1][0] === 32 && icons[3][0] === 180, JSON.stringify(icons));
    await jump(page, "#skills"); await page.waitForSelector(".core svg");
    check("the EC monogram is in the header, the skills map and the footer", await page.evaluate(() => [".brand svg", ".core svg", "footer svg"].every(s => document.querySelector(s + ' use[href="#ec"]') && document.querySelector(s).getBoundingClientRect().width > 25)));

    const school = await page.evaluate(() => { const text = e => e.textContent.replace(/\s+/g, " ").trim(), all = (s, from = document) => [...from.querySelectorAll(s)];
      return { degrees: all("#education article").map(a => ({ name: text(a.querySelector("h3")), school: text(a.querySelector(".tag")), facts: all(".facts > div", a).map(text), status: a.querySelector(".status") && text(a.querySelector(".status")) })), courses: Object.fromEntries(all(".courses section").map(s => [text(s.querySelector("h5")), all("li", s).map(text)])) }; });
    const courses = { "IT Support & Infrastructure": ["IT Foundations", "IT Applications", "Networks", "Linux Foundations", "Business of IT - Applications"], "Cybersecurity": ["Network and Security - Applications", "Cyber Defense and Countermeasures", "Penetration Testing and Vulnerability Analysis", "Digital Forensics in Cybersecurity", "Information Systems Security"], "Cloud & Automation": ["Managing Cloud Security", "Python for IT Automation"] };
    check("all twelve courses, with their exact titles", JSON.stringify(school.courses) === JSON.stringify(courses), JSON.stringify(school.courses));
    const [bachelor, master] = school.degrees;
    check("the bachelor's degree: name, school, date and program recognition", bachelor.name === "Bachelor of Science, Cybersecurity and Information Assurance" && bachelor.school === "Western Governors University" && bachelor.facts.some(f => /^Degree awarded ?November 24, 2026$/.test(f)), JSON.stringify(bachelor));
    check("the NSA line is about the program, not a certification of a person", bachelor.facts.some(f => /^Academic program recognition ?NSA Validated PoS and NSA CAE$/.test(f)) && await page.evaluate(() => document.body.textContent.match(/NSA Validated/g).length) === 1);
    check("the master's degree is admitted and has not started", master.name === "Master of Science, Cybersecurity and Information Assurance" && master.status === "Admitted · Starts January 2027" && !master.facts.length, JSON.stringify(master));
    check("no course codes", !/\b[CD]\d{3}\b/.test(await page.evaluate(() => document.getElementById("education").textContent)));

    /* Each icon shows the state it is in, and its name comes up for the pointer and the keyboard */
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    const look = id => page.$eval(id, b => [[...b.querySelectorAll("svg")].filter(s => getComputedStyle(s).visibility === "visible").map(s => s.querySelector("use").getAttribute("href")).join(), b.dataset.tip, b.getAttribute("aria-pressed")].join(" "));
    const states = [await look("#sound"), await look("#hold")];
    await page.click("#sound"); await page.click("#hold"); states.push(await look("#sound"), await look("#hold"));
    await page.click("#sound"); await page.click("#hold"); states.push(await look("#sound"), await look("#hold"));
    const off = "#i-mute Turn sound on false", playing = "#i-pause Pause motion false";
    check("the sound and motion icons show their real state", states.join("|") === [off, playing, "#i-loud Turn sound off true", "#i-play Play motion true", off, playing].join("|"), states.join(" | "));
    const tip = id => page.$eval(id, b => { const s = getComputedStyle(b, "::after"); return s.visibility === "visible" && +s.opacity > .9; });
    await page.mouse.move(400, 500); await page.waitForTimeout(400); const quiet = await tip("#sound");
    await page.hover("#sound"); await page.waitForTimeout(700); const pointed = await tip("#sound");
    await page.keyboard.press("Escape"); await page.waitForTimeout(250); const hushed = await tip("#sound");
    await page.mouse.move(400, 500); await page.focus("#nav a:last-child"); await page.keyboard.press("Tab"); await page.waitForTimeout(400); const tabbed = await tip("#sound");
    check("icon names show on hover and focus, and Escape hides them", !quiet && pointed && !hushed && tabbed, [quiet, pointed, hushed, tabbed].join());
    const size = await page.$$eval(".tools-bar > :not(.menu)", all => all.map(b => { const s = getComputedStyle(b), i = b.querySelector("svg").getBoundingClientRect(); return [b.getBoundingClientRect().height, i.width, s.borderTopLeftRadius].join(); }));
    const tight = [];
    for (const w of [320, 360, 374, 375, 390, 481, 760, 1001, 1099, 1100, 1261, 1366]) { await page.setViewportSize({ width: w, height: 768 }); await page.waitForTimeout(60); const gap = await page.evaluate(() => { const box = [document.querySelector(".brand svg"), document.querySelector(".brand span"), ...document.querySelectorAll("#nav a, .tools-bar > *")].map(e => e.getBoundingClientRect()).filter(r => r.width > 1); return Math.min(innerWidth - box.at(-1).right, ...box.slice(1).map((r, i) => r.left - box[i].right)); }); if (gap < 0) tight.push(`${w}: ${gap.toFixed(1)}`); }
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
    check("works without JavaScript", await page.isVisible("#nav") && await page.isVisible("#skill-list") && !await page.isVisible("#views") && !await page.isVisible("#open-term") && ["Point of Contact", "183", "9 certifications", "Digital Forensics in Cybersecurity", "Cut it off from the network", "root cause and scope", "Splunk Enterprise (SPL)", "ITIL 4 Foundation"].every(t => text.includes(t)));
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
    const notes = /simulated scene|illustrat|decorative|not connected to|not a real|stands? for one|one dot per|if nothing happens|bring back earlier|notes and skills|click (here|to)|scroll to|drag to/i;
    check("no captions about the pictures and no notes about the site", !notes.test(text) && !notes.test(all.replace(/\/\*[\s\S]*?\*\//g, "")), (text.match(notes) || all.match(notes) || [""])[0]);
    check("each project is classified once, and the synthetic data is mentioned once", (text.match(/synthetic/gi) || []).length === 1 && html.split("<article ").slice(1).filter(x => x.includes("data-kind") && x.split("</article>")[0].split('<p class="tag"><b>').length === 2).length === 8);
  }

  /* The governance case study: seven parts, and numbers that have to agree with each other */
  async function governance() {
    const page = await open(), tabs = page.locator("#folder > .views button"), names = await tabs.allTextContents();
    check("the case study has its seven parts", names.join() === "Risks,Governance,Compliance,Incident response,Continuity,Roadmap,Board report", names.join());
    const alone = [];
    for (let i = 0; i < names.length; i++) {
      await tabs.nth(i).focus(); await page.keyboard.press("Enter");
      alone.push(await page.$$eval("#folder .panel", (p, i) => p.every((x, n) => (x.offsetParent !== null) === (n === i)), i) && await tabs.nth(i).getAttribute("aria-pressed") === "true");
    }
    check("the keyboard opens each part, one at a time", alone.every(Boolean), alone.join());
    check("every part says its figures are hypothetical", await page.$$eval("#folder .panel", p => p.length === 7 && p.every(x => /hypothetical/i.test(x.querySelector(".say").textContent))));
    const all = await page.$eval("#governance", a => a.textContent);
    check("it is labeled as a simulated case study of a fictional company", /^Simulated case study/.test(await page.textContent("#governance .tag")) && /fictional/i.test(all));
    check("it names no school, course or employer", !/WGU|Western Governors|course|grade|assessment task|university|Amazon/i.test(all));
    /* Ratings */
    await tabs.nth(0).click();
    const level = n => n >= 15 ? "Critical" : n >= 10 ? "High" : n >= 5 ? "Moderate" : "Low";
    const read = () => page.evaluate(() => {
      const box = document.querySelector("#gov-risks .cells-5").getBoundingClientRect(), at = (v, size) => Math.floor(v / size * 5);
      return [...document.querySelectorAll("#gov-risks .cells-5 b")].map((b, i) => {
        const r = b.getBoundingClientRect(), l = at(r.x + r.width / 2 - box.x, box.width) + 1, n = 5 - at(r.y + r.height / 2 - box.y, box.height);
        const cell = document.querySelectorAll("#gov-risks .cells-5 i")[(5 - n) * 5 + l - 1].className, rate = [...document.querySelectorAll("#gov-risks .beats li")[i].querySelectorAll(".rate b")].filter(x => x.offsetParent);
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
    check("the board report counts the same ratings", (await page.$$eval("#gov-board .compare p", p => p.map(x => x.textContent))).join("|") === `${count(now, "Critical")} critical, ${count(now, "High")} high, ${count(now, "Moderate")} moderate|${count(then, "Moderate")} moderate, ${count(then, "Low")} low` && count(now, "Critical") === 4 && /^Four of eight/.test(await page.textContent("#gov-board .claim")));
    await page.click("#gov-risks .cells-5 b:nth-of-type(5)");
    check("a click on the matrix opens the risk", await page.$eval("#gov-risks .beats li:nth-child(5)", li => li.classList.contains("on") && li.querySelector("button").getAttribute("aria-expanded") === "true"));
    const plan = await page.evaluate(() => {
      const nums = e => (e.textContent.split(",  months")[0].match(/\d+/g) || []).map(Number), q = s => [...document.querySelectorAll(s)];
      const staff = q("#governance .staff").map(nums), hours = t => { const [n, u] = t.trim().split(" "); return n * { min: 1 / 60, h: 1, days: 24 }[u]; };
      return {
        controls: q("#governance .map tbody tr").map(r => nums(r.children[1])).flat(), road: q("#governance .road p").map(p => (p.firstChild.textContent.match(/\d+/g) || []).map(Number)).flat(), hire: staff.reduce((s, [a, b]) => s + b - a, 0),
        aims: q("#governance .aims").every(a => { const [, x, y, z] = a.textContent.match(/RPO (.+), RTO (.+), MTD (.+)/); return hours(x) <= hours(y) && hours(y) < hours(z); }),
        links: q("#governance .refs a").every(a => a.target === "_blank" && a.rel === "noopener" && a.protocol === "https:"), refs: q("#governance .refs a").length
      };
    });
    const every = L => [1, 2, 3, 4, 5, 6, 7, 8].every(n => L.includes(n));
    check("every risk has a control and a place in the roadmap", every(plan.controls) && every(plan.road), JSON.stringify(plan));
    check("the staffing adds up to the seven positions in the board report", plan.hire === 7 && /seven positions/.test(await page.textContent("#gov-board")), plan.hire);
    check("every recovery target is shorter than the longest outage allowed", plan.aims);
    check("eight public standards are linked", plan.refs === 8 && plan.links);
    /* Fit */
    for (const width of [320, 390, 600, 768, 1001, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      const bad = [];
      for (let i = 0; i < names.length; i++) {
        await tabs.nth(i).click();
        bad.push(...await page.evaluate(name => [...document.querySelectorAll("#folder .panel:not([hidden]) *")].filter(e => !e.closest("svg, .hide, .shot") && e.getBoundingClientRect().width && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1 || e.matches("h4, h5, p, td, th, dd, .rate") && e.scrollWidth > e.clientWidth + 1 && e.clientWidth)).map(e => name + " " + e.tagName + "." + e.className + " " + e.textContent.slice(0, 20)).slice(0, 3), names[i]));
      }
      check(`all seven parts fit at ${width}px`, !bad.length, bad.slice(0, 5).join(" | "));
    }
    await page.close();
    const plain = await open({ javaScriptEnabled: false });
    check("without scripts all seven parts are open", await plain.locator("#folder .panel:visible").count() === 7 && await plain.locator("#folder button:visible").count() === 0);
    await plain.close();
  }

  /* The network case study: the map, the panel beside it, and numbers that have to agree with each other */
  async function network() {
    const page = await open({ reducedMotion: "reduce" }), level = n => n >= 15 ? "Critical" : n >= 10 ? "High" : n >= 5 ? "Moderate" : "Low";
    await jump(page, "#console"); await page.waitForSelector("#console.ready");
    const net = (sel, n = 0) => page.locator("#network " + sel).nth(n), devices = () => page.$$eval("#net-map .node:not(.gone)", g => g.map(x => x.dataset.id)), old = () => net("#net-when button").click(), fresh = () => net("#net-when button", 1).click();
    const all = await page.$eval("#network", a => a.textContent);
    check("the network project is labeled as a simulated case study of a fictional company", /^Simulated case study/.test(await page.textContent("#network .tag")) && /fictional frozen food/.test(all) && all.includes("Conceptual simulation, not real traffic.") && /Hypothetical assessment/.test(await page.textContent("#net-risks")) && /Hypothetical/.test(await page.textContent("#net-road .say")) && /No money was spent/.test(await page.textContent("#net-cost .say")));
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
    check("seven traffic scenarios play in both networks", names.join() === "Employee access,Remote access,Customer order,Database access,VLAN crossing,Suspicious traffic,Failover" && !bad.length, bad.join(" | "));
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
    const fine = (L, word) => L.length === 10 && L.every(x => x.shown === `${level(x.l * x.n)} ${x.l * x.n}` && x.cell === { Critical: "crit", High: "high", Moderate: "mod", Low: "low" }[level(x.l * x.n)] && x.facts.includes(`${word}Likelihood ${x.l}, severity ${x.n}. ${x.shown}`));
    const now = await read(); await fresh(); await page.waitForTimeout(80); const then = await read();
    check("each network risk stands in the square of its rating", fine(now, "Today"), JSON.stringify(now.map(x => [x.l, x.n, x.shown])));
    check("the plan lowers every rating, and none stays high", fine(then, "After the fix") && then.every((x, i) => x.l * x.n < now[i].l * now[i].n && x.l * x.n < 10), JSON.stringify(then.map(x => [x.l, x.n, x.shown])));
    check("the risks are in order of their rating", now.every((x, i) => !i || x.l * x.n <= now[i - 1].l * now[i - 1].n));
    await old(); const filter = [];
    for (let i = 0; i < 4; i++) { await page.locator("#net-levels button").nth(i).click(); filter.push((await page.locator("#net-risks .beats li:visible .rate b:visible").allTextContents()).map(t => t.split(" ")[0])); }
    check("the filter shows one rating at a time", filter[0].length === 10 && ["Critical", "High", "Moderate"].every((w, i) => filter[i + 1].length === now.filter(x => level(x.l * x.n) === w).length && filter[i + 1].every(x => x === w)) && await page.locator("#net-levels button").nth(4).isDisabled(), JSON.stringify(filter));
    await page.locator("#net-levels button").nth(0).click();
    const found = [];
    for (let i = 0; i < 10; i++) { await net("#net-risks .beats h5 button", i).click(); found.push(await agree("#net-risks .beats li", i, "data-old") && await net("#net-risks .finding", i).isVisible()); }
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
    check("the arrow keys move between devices and Enter opens one", right === "fw2" && down === "core2" && /Core switch pair/.test(await net("#net-parts .unit:not([hidden]) h5").textContent()) && await page.locator("#net-map [tabindex='0']").count() === 1, right + " " + down);
    /* Full screen */
    await tool("expand").click(); const wide = await page.evaluate(() => { const d = document.querySelector(".net-full"), c = document.getElementById("console").getBoundingClientRect(); return d.open && d.contains(document.getElementById("console")) && c.width === innerWidth && Math.round(c.height) === innerHeight; });
    await page.keyboard.press("Control+Backquote"); await page.waitForTimeout(150); const quiet = await page.locator(".drawer:visible, #drawer:visible").count() === 0;
    await page.locator(".node[data-id=siem]").click(); const inside = /TCP 6514/.test(await net("", 0).count() ? await page.textContent("#net-parts .unit:not([hidden])") : "");
    await page.keyboard.press("Escape"); await page.waitForTimeout(80);
    check("the map opens in full screen, works there, and Escape brings it back", wide && quiet && inside && await page.evaluate(() => !document.querySelector(".net-full").open && document.querySelector("#network > #console") && document.activeElement.dataset.do === "expand"));

    /* The numbers behind it */
    const facts = await page.evaluate(() => {
      const q = s => [...document.querySelectorAll("#network " + s)], num = t => +t.replace(/\D/g, "");
      const range = t => { const [ip, bits] = t.split("/"), start = ip.split(".").reduce((n, x) => n * 256 + +x, 0), size = 2 ** (32 - bits); return [start, size]; };
      const nets = q("#net-plan .map:not(.rules) tbody tr").map(r => ({ vlan: r.cells[0].textContent, at: range(r.cells[2].textContent), hosts: +r.cells[3].textContent }));
      const cost = q(".costs dd b").map(b => num(b.textContent)), months = q(".road li").map(li => li.textContent.match(/onths (\d+) to (\d+)/).slice(1).map(Number)), covers = q(".road li p:first-of-type").map(p => ((p.firstChild.nodeType === 3 ? p.firstChild.data : "").match(/\d+/g) || []).map(Number));
      return {
        nets: nets.length === 11 && nets.every(n => n.at[0] % n.at[1] === 0 && n.hosts === n.at[1] - 2) && nets.every((a, i) => nets.every((b, j) => i === j || a.at[0] + a.at[1] <= b.at[0] || b.at[0] + b.at[1] <= a.at[0])),
        drawn: [...document.querySelectorAll(".net-fresh .zone-name")].flatMap(t => t.textContent.match(/\d+/g)).sort().join() === nets.map(n => n.vlan).sort().join(),
        rules: q(".rules tbody tr").length === 13 && /Deny/.test(q(".rules tbody tr").at(-1).textContent), cost: cost.slice(0, 4).reduce((a, b) => a + b) + cost[4] === num(q(".sum b")[0].textContent) && cost[4] === cost.slice(0, 4).reduce((a, b) => a + b) / 10, bars: q(".costs i").every((e, i) => Math.abs(e.offsetWidth / q(".costs i")[0].offsetWidth - cost[i] / cost[0]) < .01 || !e.offsetWidth),
        plan: q("#net-risks .finding").every((f, i) => { const mine = months.filter((_, n) => covers[n].includes(i + 1)); return mine.length && f.textContent.includes(`Months ${Math.min(...mine.map(m => m[0]))} to ${Math.max(...mine.map(m => m[1]))}`); }),
        phases: months.length === 8 && months.at(-1)[1] === 15, decisions: q(".decide tbody tr").length === 12, links: q(".refs a").length === 8 && q(".refs a").every(a => a.target === "_blank" && a.rel === "noopener" && a.protocol === "https:")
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
      for (let i = 0; i < 4; i++) { await page.locator("#net-folder > .views button").nth(i).click(); out.push(...await page.evaluate(() => [...document.querySelectorAll("#net-folder .panel:not([hidden]) *, #network .gist *")].filter(e => !e.closest(".hide, thead") && e.getBoundingClientRect().width > 1 && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1 || e.matches("h4, h5, p, td, th, dd") && e.scrollWidth > e.clientWidth + 1)).map(e => e.tagName + " " + e.textContent.slice(0, 20)))); }
      check(`the network project fits at ${width}px`, !out.length, [...new Set(out)].slice(0, 6).join(" | "));
    }
    await page.close();
  }
  async function network2() {
    /* With motion: the traffic moves, and the first scenario starts by itself */
    const page = await open(); await jump(page, "#console"); await page.waitForSelector("#console.ready");
    check("the first scenario plays when the map comes into view, next to the changes", await until(page, () => document.querySelector(".pulse.on")) && await page.isVisible("#net-changes") && await page.locator("#net-flows [aria-pressed=true]").textContent() === "Employee access");
    await page.locator("#net-flows button").nth(4).click(); await page.waitForTimeout(700);
    const a = await page.getAttribute(".pulse", "cx") + await page.getAttribute(".pulse", "cy"); await page.waitForTimeout(250);
    check("the traffic moves along its path", a !== await page.getAttribute(".pulse", "cx") + await page.getAttribute(".pulse", "cy"));
    const pause = await page.locator("#hold").boundingBox(), press = () => page.mouse.click(pause.x + pause.width / 2, pause.y + pause.height / 2);
    await press(); await page.waitForTimeout(100); const b = await page.getAttribute(".pulse", "cx"); await page.waitForTimeout(300);
    check("the pause button stops it", await page.getAttribute("#hold", "aria-pressed") === "true" && b === await page.getAttribute(".pulse", "cx")); await press();
    check("a blocked path ends with a stop mark before the firewall lets it through", await until(page, () => document.querySelectorAll(".trail .stop").length === 1 && document.getElementById("net-say").textContent === "Blocked at the firewall and logged.", null, 12000) && await page.textContent("#console > [role=status]") === "Blocked at the firewall and logged.");
    await page.close();
    const phone = await open({ ...devices["iPhone 13"], defaultBrowserType: undefined }); await jump(phone, "#console"); await phone.waitForSelector("#console.ready");
    await phone.locator(".node[data-id=waf]").tap(); await phone.locator("#net-more").tap(); await phone.waitForTimeout(700);
    check("on a phone a tap on a device leads to its details", await phone.evaluate(() => { const r = document.querySelector("#net-parts .unit:not([hidden])").getBoundingClientRect(); return document.querySelector("#net-parts .unit:not([hidden])").dataset.id === "waf" && r.top > 0 && r.top < innerHeight; }));
    await phone.locator("#net-side .views button").nth(3).tap(); await phone.locator("#net-risks .beats h5 button").nth(1).tap(); await phone.locator("#net-risks .on .to-map").tap(); await phone.waitForTimeout(800);
    check("and a risk leads back to the map", await phone.evaluate(() => { const r = document.querySelector(".node.lit").getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }));
    await phone.locator("[data-do=expand]").tap(); await phone.waitForTimeout(700);
    check("the full-screen map fills the width of a phone", await phone.evaluate(() => { const r = document.querySelector(".node[data-id=internet] rect").getBoundingClientRect(); return r.width > innerWidth * .85; }));
    await phone.close();
    const plain = await open({ javaScriptEnabled: false });
    check("without scripts every word of the network project can be read", await plain.locator("#network .unit:visible").count() === 23 && await plain.locator("#network .flow-case li:visible").count() === 36 && await plain.locator("#network .finding:visible").count() === 10 && await plain.locator("#net-folder .panel:visible").count() === 4 && await plain.locator("#network button:visible").count() === 0, [await plain.locator("#network .flow-case li").count(), await plain.locator("#network button:visible").count()].join());
    await plain.close();
  }

  const groups = { layout: () => layout([320, 390, 700, 768, 1024, 1366]), layout2: () => layout([360, 600, 760, 1121, 1300, 1920]), layout3: () => layout([520, 820, 960, 1001, 1261, 2560]), first, menu, projects, terminal, skills, phone, motion, scenes, sound, facts, governance, network, network2, access };
  const wanted = process.argv.slice(2);
  await Promise.all(Object.entries(groups).filter(([name]) => !wanted.length || wanted.includes(name)).map(([name, run]) => run().catch(e => check(name + " ran to the end", false, e.message.slice(0, 300)))));
  check("no browser errors or outside requests", !errors.length, errors.join(" | "));
  await browser.close();
  server.close();
  console.log(failed ? `${failed} failed` : "All passed");
  process.exitCode = failed ? 1 : 0;
})();
