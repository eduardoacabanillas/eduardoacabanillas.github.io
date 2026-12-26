/* The terminal. It only knows the commands in the list below, and it never runs code.
   Every answer is read from the page itself, so the two can't disagree. */
const $ = (s, from = document) => from.querySelector(s), $$ = (s, from = document) => [...from.querySelectorAll(s)];
const say = e => (typeof e === "string" ? $(e) : e)?.textContent.replace(/\s+/g, " ").trim() || "";
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const past = []; /* shared, so the up arrow works in both terminals */

const link = (href, label) => { const a = make("a", "", label); a.href = href; return a; };
const outside = (a, label) => { const b = link(a.href, label || say(a)); b.target = "_blank"; b.rel = "noopener"; b.setAttribute("aria-describedby", "new-tab"); return b; };
const row = (left, ...right) => make("p", "row", make("span", "", left), make("span", "", ...right));
const note = t => make("p", "faint", t);
const head = t => make("p", "strong", t);

const jobs = () => $$(".log > li").map(li => ({ when: say($(".when b", li)), role: say($("h3", li)), did: $$(".score li, .did li", li).map(say) }));
const areas = () => $$("#skill-list > li").map(li => ({ name: say($("h3", li)), list: $$("ul li", li).map(say) }));
const files = () => $$("#projects article").map(a => ({ id: "#" + a.id, name: say($("h3", a)), kind: say($(".tag b", a)) }));
const same = (a, b) => a.toLowerCase().replace(/[^a-z0-9+]/g, "").includes(b.toLowerCase().replace(/[^a-z0-9+]/g, ""));

/* go: where the page moves to when the command runs in the pop-up terminal */
const commands = {
  help: { about: "List every command", run: t => [...Object.entries(commands).filter(([, c]) => c.about).map(([n, c]) => { const r = row(t.button(n), c.about); r.classList.add("slim"); return r; }), note("Tab completes a command. The up and down arrows bring back earlier ones.")] },
  whoami: { about: "Who this site belongs to", run: () => [head(say(".brand")), make("p", "", say("h1 span"))] },
  about: { about: "A short introduction", go: "#home", run: () => [make("p", "", say(".summary")), make("p", "", say("#contact .contact > p").split(". ").pop())] },
  skills: { about: "Skills by area. Try: skills networking", go: "#skills", run: (t, arg) => {
    const all = areas(), hit = arg && all.find(a => same(a.name, arg));
    if (hit) return [head(hit.name), ...hit.list.map(s => make("p", "item", s))];
    const found = arg && all.flatMap(a => a.list.filter(s => same(s, arg)).map(s => row(a.name, s)));
    if (found?.length) return found;
    return [...(arg ? [note(`No skill matches "${arg}". These are the areas.`)] : []), ...all.map(a => row(t.button("skills " + a.name.toLowerCase(), a.name), a.list.length + " skills"))];
  } },
  projects: { about: "All projects. Try: projects 2", go: "#projects", run: (t, arg) => {
    const all = files();
    if (!arg) return [...all.map((f, i) => row(t.button("projects " + (i + 1), String(i + 1)), f.name, make("em", "", f.kind)))];
    const f = all[arg - 1] || all.find(f => same(f.name + f.id, arg));
    if (!f) return [note(`There is no project "${arg}". There are ${all.length}.`), t.button("projects")];
    const at = $(f.id), parts = $$(".beats li", at);
    t.go = f.id;
    return [head(f.name), note(say($(".tag", at))), ...$$(".lead", at).map(p => make("p", "", say(p))), ...parts.map(d => row(say($("h4", d)), say($("p", d)))), ...$$(".claim, .access > p, .found", at).map(p => make("p", "", say(p)))];
  } },
  experience: { about: "Work history", go: "#experience", run: () => [note(say(".firm")), ...jobs().flatMap(j => [row(j.when, make("b", "", j.role)), ...j.did.map(d => make("p", "item", d))])] },
  education: { about: "Degrees", go: "#education", run: () => [note($(".wgu img").alt), ...$$("#education article").flatMap(a => [head(say($("h3", a))), make("p", "", say($(".tag", a)))])] },
  certs: { about: "Certifications, with links to verify them", go: "#certifications", run: () => $$(".certs li").map(li => { const a = $("a", li), name = say($("h3", li)); return row(name, a ? Object.assign(outside(a, "Verify"), { ariaLabel: "Verify " + name }) : say($("p", li))); }) },
  resume: { about: "Download my résumé (PDF)", run: () => { const a = $("a[download]"); a.click(); return [make("p", "", "Downloading the résumé. If nothing happens, ", Object.assign(link(a.href, "use this link"), { download: "" }), ".")]; } },
  contact: { about: "How to reach me", go: "#contact", run: () => { const m = $(".mail"); return [row("Email", link(m.href, say(m))), ...$$("#contact .actions a[target]").map(a => row(say(a), outside(a, a.href.replace(/^https:\/\/(www\.)?|\/$/g, ""))))]; } },
  github: { about: "Open my GitHub", run: () => open("GitHub") },
  linkedin: { about: "Open my LinkedIn", run: () => open("LinkedIn") },
  clear: { about: "Clear the screen", run: t => { t.clear(); return []; } }
};
/* Other words people are likely to try */
const also = { ls: "help", man: "help", "?": "help", name: "whoami", project: "projects", open: "projects", skill: "skills", work: "experience", jobs: "experience", certifications: "certs", cert: "certs", school: "education", degree: "education", cv: "resume", "résumé": "resume", email: "contact", hire: "contact", cls: "clear" };
function open(name) {
  const a = $$("#contact .actions a").find(a => say(a) === name);
  a.click();
  return [make("p", "", `Opening ${name} in a new tab. If nothing happens, `, outside(a, "use this link"), ".")];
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
  const who = () => { const s = make("span", "who", make("i", "", "visitor@portfolio"), ":", make("b", "", "~"), "$"); s.setAttribute("aria-hidden", "true"); return s; };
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
        if (name) answer.append(...commands[name].run(term, rest.join(" ")));
        else {
          const guess = Object.keys(commands).map(c => [apart(key, c), c]).sort((a, b) => a[0] - b[0])[0];
          answer.append(make("p", "", `${word.slice(0, 30)}: command not found. `, ...(guess[0] < 3 ? ["Did you mean ", term.button(guess[1]), "?"] : ["Type ", term.button("help"), " to see what works."])));
        }
        if (name === "clear") { show(); return; }
        [...answer.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 14)));
        if (term.go) { if (move) move(term.go); else answer.append(make("p", "", link(term.go, "Go to this part of the page"))); }
        out.append(answer);
      }
      out.scrollTop = echo.offsetTop - out.offsetTop - 4;
      show();
    }
  };
  /* What Tab would fill in */
  function options(v = input.value.toLowerCase()) {
    const [word, ...rest] = v.split(" ");
    if (!rest.length) return word ? Object.keys(commands).filter(c => c.startsWith(word)) : [];
    const more = { skills: () => areas().map(a => a.name.toLowerCase()), projects: () => files().map(f => f.id.slice(1)) }[word];
    return more ? more().map(m => word + " " + m).filter(m => m.startsWith(v)) : [];
  }
  function show() {
    const v = input.value, first = v && options()[0], end = input.selectionStart === v.length;
    ghost.textContent = first && end ? first.slice(v.length) : "";
    ghost.style.left = v.length + "ch"; caret.style.left = input.selectionStart + "ch";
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
  for (const type of ["input", "keyup", "click", "focus"]) input.addEventListener(type, show);
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-run]");
    if (b) { term.run(b.dataset.run); if (matchMedia("(hover:hover)").matches) input.focus({ preventScroll: true }); }
    else if (e.target.closest(".line")) input.focus({ preventScroll: true });
  });
  tips.append(...["help", "projects", "skills", "experience", "certs", "education", "contact", "resume"].map(c => term.button(c)));
  if (first) term.run(first, true); else out.append(note("Type help for a list of commands."));
  return term;
}
