/* The terminal. It only knows the commands in the list below, and it never runs code.
   Every answer is read from the homepage, so the two can't disagree. On a project page, read() gets the homepage first. */
let page = document, base = location.href.split("#")[0], lost = false;
export async function read() {
  if (document.getElementById("gallery")) return;
  base = new URL("../", import.meta.url).href;
  try {
    const answer = await fetch(base);
    if (!answer.ok) throw new Error(answer.status);
    page = new DOMParser().parseFromString(await answer.text(), "text/html");
  } catch { lost = true; }
}
/* The full address of a link in the homepage */
const whole = a => new URL(a.getAttribute("href"), base).href;

const $ = (s, from = page) => from.querySelector(s), $$ = (s, from = page) => [...from.querySelectorAll(s)];
const say = e => (typeof e === "string" ? $(e) : e)?.textContent.replace(/\s+/g, " ").trim() || "";
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const past = []; /* shared, so the up arrow works in both terminals */

const link = (href, label) => { const a = make("a", "", label); a.href = href; return a; };
const outside = (a, label) => { const b = link(whole(a), label || say(a)); b.target = "_blank"; b.rel = "noopener"; b.setAttribute("aria-describedby", "new-tab"); return b; };
const short = a => whole(a).replace(/^https:\/\/(www\.)?|\/$/g, "");
const row = (left, ...right) => make("p", "row", make("span", "", left), make("span", "", ...right));
const note = t => make("p", "faint", t);
const head = t => make("p", "strong", t);

const jobs = () => $$(".log > li").map(li => ({ when: say($(".when b", li)), role: say($("h3", li)), did: $$(".score li, .did li", li).map(say) }));
const areas = () => $$("#skill-list > li").map(li => ({ name: say($("h3", li)), list: $$("ul li", li).map(say) }));
const files = () => $$("#gallery .card").map(c => ({ id: c.id, name: say($("h3", c)), kind: say($(".tag b", c)), tag: say($(".tag", c)), about: say($(".blurb", c)), tech: say($(".tech", c)).replace(/^Technologies: /, ""), url: whole($("a", c)) }));
const slug = f => f.url.split("/").at(-2);
const same = (a, b) => a.toLowerCase().replace(/[^a-z0-9+]/g, "").includes(b.toLowerCase().replace(/[^a-z0-9+]/g, ""));

/* The project someone means: its number in the list, or a part of its name */
function project(t, arg, found) {
  const all = files(), f = all[arg - 1] || all.find(f => same(f.name + f.id + slug(f), arg));
  t.go = "";
  return f ? found(f) : [note(`No project matches "${arg}".`), t.button("projects")];
}

/* go: where the page moves to when the command runs in the pop-up terminal */
const commands = {
  help: { run: t => Object.entries(commands).filter(([, c]) => c.about).map(([n, c]) => { const r = row(t.button(n), c.about); r.classList.add("slim"); return r; }) },
  whoami: { about: "Name and field", run: () => [head(say(".brand")), make("p", "", say("h1 span"))] },
  about: { about: "About me", go: "#about", run: () => [...$$(".bio p").map(p => make("p", "", say(p))), make("p", "", say("#contact .contact > p").split(". ").pop())] },
  skills: { about: "Skills by area", go: "#skills", run: (t, arg) => {
    const all = areas(), hit = arg && all.find(a => same(a.name, arg));
    if (hit) return [head(hit.name), ...hit.list.map(s => make("p", "item", s))];
    const found = arg && all.flatMap(a => a.list.filter(s => same(s, arg)).map(s => row(a.name, s)));
    if (found?.length) return found;
    return [...(arg ? [note(`No skill matches "${arg}".`)] : []), ...all.map(a => row(t.button("skills " + a.name.toLowerCase(), a.name), a.list.length + " skills"))];
  } },
  projects: { about: "All projects", go: "#projects", run: (t, arg) => {
    if (!arg) return files().map((f, i) => row(t.button("projects " + (i + 1), String(i + 1)), link(f.url, f.name), make("em", "", f.kind)));
    return project(t, arg, f => [head(f.name), note(f.tag), make("p", "", f.about), row("Technologies", f.tech), make("p", "", link(f.url, "View Project"))]);
  } },
  open: { about: "Open a project page (open 2)", run: (t, arg) => {
    const other = { github: "github", linkedin: "linkedin", resume: "resume", "résumé": "resume" }[arg.toLowerCase()];
    if (other) return commands[other].run(t);
    if (!arg) return [note("Usage: open <number or name>"), ...commands.projects.run(t)];
    return project(t, arg, f => { setTimeout(() => location.assign(f.url), 350); return [make("p", "", "Opening ", link(f.url, f.name))]; });
  } },
  experience: { about: "Work history", go: "#experience", run: () => [note(say(".firm")), ...jobs().flatMap(j => [row(j.when, make("b", "", j.role)), ...j.did.map(d => make("p", "item", d))])] },
  education: { about: "Degrees", go: "#education", run: () => $$("#education article").flatMap(a => [
    head(say($("h3", a))), note(say($(".tag", a))), ...$$(".status", a).map(p => make("p", "", say(p))),
    ...$$(".facts > div, .courses section", a).map(d => row(say($("dt, h5", d)), $$("dd, li", d).map(x => say(x)).join(", ")))
  ]) },
  certs: { about: "Certifications and verification", go: "#certifications", run: () => $$(".certs li").map(li => { const a = $("a", li), name = say($("h3", li)); return row(name, a ? Object.assign(outside(a, "Verify"), { ariaLabel: "Verify " + name }) : say($("p", li))); }) },
  resume: { about: "View résumé", run: () => { const to = new URL("resume/", base).href, pdf = $("a[download]", document); setTimeout(() => location.assign(to), 350); return [make("p", "", "Opening ", link(to, "Résumé")), ...(pdf ? [make("p", "", Object.assign(link(pdf.href, "Download PDF"), { download: "" }))] : [])]; } },
  contact: { about: "Email and profiles", go: "#contact", run: () => { const m = $(".mail"); const rows = [row("Email", link(whole(m), say(m))), ...$$("#contact .actions a[target]").map(a => row(say(a), outside(a, short(a))))]; rows.forEach(r => r.classList.add("near")); return rows; } },
  github: { about: "Open GitHub", run: () => visit("GitHub") },
  linkedin: { about: "Open LinkedIn", run: () => visit("LinkedIn") },
  clear: { about: "Clear screen", run: t => { t.clear(); return []; } }
};
/* Other words people are likely to try */
const also = { ls: "help", man: "help", "?": "help", name: "whoami", project: "projects", cat: "projects", cd: "open", skill: "skills", work: "experience", jobs: "experience", certifications: "certs", cert: "certs", school: "education", degree: "education", cv: "resume", "résumé": "resume", email: "contact", hire: "contact", cls: "clear" };
/* The contact section, with these two links, is on every page except "Page Not Found", which uses the links of the homepage */
function visit(name) {
  const find = where => $$("#contact .actions a", where).find(a => say(a) === name), here = find(document), a = here || find(page);
  if (!a) return [note("Unable to load data. Check the connection and reload the page.")];
  (here || outside(a)).click();
  return [make("p", "", "Opening ", outside(a, short(a)))];
}
/* How many letters apart two words are, to guess what a typo meant */
function apart(a, b) {
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = n; }
  return r[b.length];
}

/* move(hash): scrolls the page. close(): closes the pop-up. Both are only given to the pop-up.
   first: a command to start with. It stays out of the history. */
export function createTerminal({ move, close, first, play = () => {} } = {}) {
  const out = make("div", "out"), input = make("input"), ghost = make("span", "ghost"), caret = make("i", "caret"), tips = make("div", "tips");
  out.setAttribute("role", "log"); out.setAttribute("aria-label", "Terminal output"); out.tabIndex = 0;
  for (const [k, v] of Object.entries({ type: "text", "aria-label": "Type a command", autocomplete: "off", autocapitalize: "none", spellcheck: "false", enterkeyhint: "go", maxlength: "60" })) input.setAttribute(k, v);
  caret.setAttribute("aria-hidden", "true"); ghost.setAttribute("aria-hidden", "true");
  const who = () => { const s = make("span", "who", make("i", "", "visitor@portfolio", make("s", "", ":")), make("b", "", "~"), "$"); s.setAttribute("aria-hidden", "true"); return s; };
  const line = make("div", "line", who(), make("span", "entry", input, ghost, caret));
  tips.setAttribute("role", "group"); tips.setAttribute("aria-label", "Suggested commands");
  const el = make("div", "term", out, line, tips);
  let back = 0, draft = "";

  const term = {
    el, input, go: "",
    button(command, label = command) { const b = make("button", "cmd", label); b.type = "button"; b.dataset.run = command; if (label !== command) b.setAttribute("aria-label", command); return b; },
    clear() { out.replaceChildren(); },
    run(typed, quiet) {
      const text = typed.trim().replace(/\s+/g, " ");
      const [verb, ...extra] = text.split(" "), echo = make("p", "echo", who(), " " + verb);
      if (extra.length) echo.append(" ", make("em", "", extra.join(" ")));
      out.append(echo);
      input.value = ""; back = 0; draft = "";
      if (text) {
        if (!quiet && past.at(-1) !== text) past.push(text);
        const [word, ...rest] = text.split(" "), key = word.toLowerCase(), name = Object.hasOwn(commands, key) ? key : Object.hasOwn(also, key) ? also[key] : "";
        if (["exit", "quit", "close"].includes(key) && close) return close();
        term.go = commands[name]?.go || "";
        const answer = make("div", "answer");
        if (lost && name && !["help", "resume", "github", "linkedin", "clear"].includes(name)) { term.go = ""; answer.append(note("Unable to load data. Check the connection and reload the page.")); }
        else if (name) answer.append(...commands[name].run(term, rest.join(" ")));
        else {
          const guess = Object.keys(commands).map(c => [apart(key, c), c]).sort((a, b) => a[0] - b[0])[0];
          answer.append(make("p", "", `${word.slice(0, 30)}: command not found. `, ...(guess[0] < 3 ? ["Did you mean ", term.button(guess[1]), "?"] : ["Try ", term.button("help"), "."])));
        }
        if (name === "clear") { show(); return; }
        [...answer.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 14)));
        /* The pop-up moves the page. A section that is only on the homepage gets a link instead. */
        if (term.go) {
          const near = page === document || term.go === "#contact" && $("#contact", document);
          if (near && move) move(term.go); else answer.append(make("p", "", link(near ? term.go : base + term.go, near ? "View on the page" : "View on the homepage")));
        }
        out.append(answer);
      }
      out.scrollTop = echo.offsetTop - 20; /* clear of the soft edge */
      show();
    }
  };
  /* What Tab would fill in */
  const names = () => files().map(slug);
  function options(v = input.value.toLowerCase()) {
    const [word, ...rest] = v.split(" ");
    if (!rest.length) return word ? Object.keys(commands).filter(c => c.startsWith(word)) : [];
    const more = { skills: () => areas().map(a => a.name.toLowerCase()), projects: names, open: names }[word];
    return more ? more().map(m => word + " " + m).filter(m => m.startsWith(v)) : [];
  }
  function show() {
    const v = input.value, first = v && options()[0], end = input.selectionStart === v.length;
    ghost.textContent = first && end ? first.slice(v.length) : "";
    /* A long command scrolls inside the field, and these two scroll with it */
    for (const [e, at] of [[ghost, v.length], [caret, input.selectionStart]]) e.style.left = `calc(${at}ch - ${input.scrollLeft}px)`;
  }
  input.addEventListener("keydown", e => {
    if (e.isComposing) return;
    if (e.key === "Enter") { e.preventDefault(); play("press"); term.run(input.value); }
    else if (e.key === "Tab" && !e.shiftKey && input.value) {
      const all = options();
      if (!all.length || all[0] === input.value.toLowerCase()) return; /* nothing to fill in, so Tab moves on as usual */
      e.preventDefault();
      let common = all[0];
      while (!all.every(a => a.startsWith(common))) common = common.slice(0, -1);
      if (common.length > input.value.length) input.value = common;
      else { out.append(make("p", "choices", ...all.flatMap(a => [term.button(a), " "]))); out.scrollTop = out.scrollHeight; }
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (!back) draft = input.value;
      back = Math.max(0, Math.min(past.length, back + (e.key === "ArrowUp" ? 1 : -1)));
      input.value = back ? past[past.length - back] : draft;
      input.setSelectionRange(99, 99);
    } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); term.clear(); }
    else if (e.key.length === 1) play("key");
    requestAnimationFrame(show);
  });
  for (const type of ["input", "keyup", "click", "focus", "scroll"]) input.addEventListener(type, show);
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-run]");
    if (b) { term.run(b.dataset.run); if (matchMedia("(hover:hover)").matches) input.focus({ preventScroll: true }); }
    else if (e.target.closest(".line")) input.focus({ preventScroll: true });
  });
  tips.append(...["help", "projects", "skills", "experience", "certs", "education", "contact"].map(c => term.button(c)));
  if (first) term.run(first, true);
  return term;
}
