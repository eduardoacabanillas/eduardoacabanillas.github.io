/* Browser tests for the portfolio. Run: node tests/site.test.js */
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

  async function layout() {
    for (const width of [320, 360, 390, 520, 600, 760, 768, 820, 960, 1024, 1120, 1121, 1280, 1366, 1920, 2560]) {
      const page = await open({ viewport: { width, height: 800 }, reducedMotion: "reduce" });
      const wide = await page.evaluate(() => {
        const bad = [...document.querySelectorAll("body *")].filter(e => {
          if (e.closest(".screen, .skip, svg, .scene, .deck, details:not([open]) dl, nav:not(.open)")) return false;
          const r = e.getBoundingClientRect();
          return r.width && (r.right > innerWidth + 1 || r.left < -1);
        }).map(e => e.tagName + "." + e.className);
        return [document.documentElement.scrollWidth - innerWidth, ...bad.slice(0, 4)];
      });
      check(`nothing runs off the screen at ${width}px`, wide.length === 1 && wide[0] <= 0, wide.length > 1 ? wide.join(" ") : "");
      await page.context().close();
    }
  }

  async function firstScreen() {
    for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080]]) {
      const page = await open({ viewport: { width, height } });
      const low = await page.evaluate(() => Math.max(...[...document.querySelectorAll("h1, .roles, .hero .actions, .proof")].map(e => e.getBoundingClientRect().bottom)));
      check(`role, buttons and qualifications fit the first screen at ${width}x${height}`, low <= height, Math.round(low));
      await page.context().close();
    }
  }

  async function desktop() {
    const page = await open();
    for (const id of ["projects", "skills", "experience", "certifications", "contact", "home"]) {
      await page.click(`#nav a[href="#${id}"]`);
      const there = await page.waitForFunction(id => {
        const top = document.getElementById(id).getBoundingClientRect().top;
        return document.querySelector("#nav [aria-current]")?.hash === "#" + id && top > -20 && top < innerHeight * .5;
      }, id, { timeout: 8000 }).then(() => true, () => false);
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
    const verify = await page.$$eval('.certs a', a => a.map(x => x.href));
    check("seven different Verify links", verify.length === 7 && new Set(verify).size === 7 && verify.every(v => v.startsWith("https://")));

    /* Screenshot zoom */
    const buttons = page.locator("#views button");
    const seen = new Set();
    await page.locator("#screen").scrollIntoViewIfNeeded();
    for (let i = 0; i < 6; i++) {
      await buttons.nth(i).click();
      await page.waitForTimeout(800);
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
    for (const summary of await page.$$("details summary")) {
      await summary.focus();
      await page.keyboard.press("Enter");
    }
    check("every detail section opens from the keyboard", await page.$$eval("details", d => d.every(x => x.open)));
    await page.context().close();
  }

  async function phone() {
    const page = await open({ ...devices["iPhone 13"], defaultBrowserType: undefined });
    await page.waitForTimeout(300);
    check("menu starts closed", !await page.isVisible("#nav"));
    await page.tap("#menu");
    check("menu opens", await page.isVisible("#nav") && await page.getAttribute("#menu", "aria-expanded") === "true");
    await page.keyboard.press("Escape");
    check("Escape closes the menu", !await page.isVisible("#nav") && await page.evaluate(() => document.activeElement.id === "menu"));
    await page.tap("#menu");
    await page.tap('#nav a[href="#skills"]');
    await page.waitForFunction(() => Math.abs(document.getElementById("skills").getBoundingClientRect().top - 82) < 25, null, { timeout: 5000 }).catch(() => {});
    check("menu link works and closes the menu", !await page.isVisible("#nav") && await page.$eval("#skills", e => Math.abs(e.getBoundingClientRect().top - 82) < 25));
    const small = await page.$$eval("a, button, summary", all => all.filter(x => x.offsetParent && !x.closest(".skip")).map(x => [x.textContent.trim().slice(0, 24), Math.round(x.getBoundingClientRect().height)]).filter(x => x[1] < 24));
    check("every tap target is at least 24px tall", !small.length, JSON.stringify(small));
    await page.context().close();
  }

  async function motion() {
    const page = await open();
    await page.waitForSelector("#hold:not([hidden])");
    const top = f => page.evaluate(f => { const r = document.querySelector(".space").getBoundingClientRect(); scrollBy({ top: r.top - innerHeight * f, behavior: "instant" }); }, f);
    await top(.7); await page.waitForTimeout(200);
    check("the dashboard floats in pieces on the way in", await page.evaluate(() => document.querySelectorAll(".piece").length === 7 && !document.getElementById("deck").matches(".flat")));
    await top(.1); await page.waitForTimeout(200);
    check("the dashboard is flat and readable once in view", await page.$eval("#deck", d => d.matches(".flat") && getComputedStyle(d).transform === "none" && getComputedStyle(d.querySelector("img")).filter === "none"));
    await page.locator(".seq").scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
    const running = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && a.animationName).length);
    const before = await running();
    await page.evaluate(() => document.getElementById("hold").click());
    const picture = () => page.$eval("#events", c => c.toDataURL());
    await page.locator("#events").scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
    const a = await picture(); await page.waitForTimeout(300);
    check("Pause motion stops everything that moves by itself", before > 0 && await running() === 0 && a === await picture() && await page.textContent("#hold") === "Play motion", before + " were moving");
    await page.click("#steps button:nth-child(4)");
    check("the log steps still work while paused", a !== await picture());
    check("without a graphics card the still sea picture stays", await page.evaluate(() => !document.getElementById("sea").matches(".on") && document.querySelector(".hero .scene img").naturalWidth > 0));
    await page.context().close();

    /* The test browser has no graphics card, so pretend it does */
    const live = await browser.newContext({ viewport: { width: 700, height: 500 } });
    await live.addInitScript(() => { const get = WebGLRenderingContext.prototype.getParameter; WebGLRenderingContext.prototype.getParameter = function (k) { return k === 37446 ? "card" : get.call(this, k); }; });
    const sea = await live.newPage();
    sea.on("pageerror", e => errors.push(e.message));
    await sea.goto(url);
    check("with a graphics card the live sea takes over", await sea.waitForSelector("#sea.on", { timeout: 15000 }).then(() => true, () => false));
    await live.close();
  }

  async function access() {
    let page = await open({ reducedMotion: "reduce" });
    await page.keyboard.press("Tab");
    check("first Tab stop skips to the content", (await page.evaluate(() => document.activeElement.textContent)).startsWith("Skip"));
    check("no motion when the visitor asks for less", await page.evaluate(() => document.getAnimations().length === 0 && document.getElementById("hold").hidden && !document.querySelector(".piece")));
    check("no repeated ids", await page.evaluate(() => { const i = [...document.querySelectorAll("[id]")].map(e => e.id); return i.length === new Set(i).size; }));
    check("no cookies or stored data", !(await page.context().cookies()).length && await page.evaluate(() => localStorage.length + sessionStorage.length) === 0);
    await page.context().close();

    page = await open({ viewport: { width: 1920, height: 1400 }, reducedMotion: "reduce" });
    await page.click('#nav a[href="#contact"]');
    check("Contact is marked on a tall screen", await page.waitForFunction(() => document.querySelector("#nav [aria-current]")?.hash === "#contact", null, { timeout: 5000 }).then(() => true, () => false));
    await page.context().close();

    page = await open({ javaScriptEnabled: false, viewport: { width: 390, height: 800 } });
    check("works without JavaScript", await page.isVisible("#nav") && !await page.isVisible("#views") && await page.$eval("#screen img", i => getComputedStyle(i).filter) === "none");
    await page.context().close();
  }

  await Promise.all([layout(), firstScreen(), desktop(), phone(), motion(), access()]);
  check("no browser errors or outside requests", !errors.length, errors.join(" | "));
  await browser.close();
  server.close();
  console.log(failed ? `${failed} failed` : "All passed");
  process.exitCode = failed ? 1 : 0;
})();
