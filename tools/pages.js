/* Keeps the shared parts of the project pages the same as index.html.

   node tools/pages.js          writes the shared parts into every page and the resume, plus 404.html and sitemap.xml
   node tools/pages.js --check  changes nothing, and fails if a page is out of date

   Edit the header, the footer, the contact section, the project cards and the version number in index.html, then run this.
   Edit the text of a project, or of the resume, in its own page. Everything between <!-- shared:... --> marks is written by this file. */
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), site = "https://eduardoacabanillas.github.io/", up = "../../";
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const home = read("index.html"), check = process.argv.includes("--check");
const find = (text, pattern, what) => { const m = text.match(pattern); if (!m) throw new Error("Not found: " + what); return m[1] ?? m[0]; };

const version = find(home, /<meta name="version" content="([^"]+)">/, "version");
const icons = new Map([...home.matchAll(/<symbol id="([^"]+)".*?<\/symbol>/g)].map(m => [m[1], m[0]]));

/* The projects on the homepage are the list: their order, address, title and words. The small pictures are in tools/pictures.html. */
const pictures = new Map([...read("tools/pictures.html").matchAll(/<!-- (\S+) -->\n(<div[^\n]+)/g)].map(m => [m[1], m[2]]));
const projects = [...home.matchAll(/<li class="project" id="([^"]+)"[\s\S]*?(<div class="about">[\s\S]*?\n\s+<\/div>)\n\s+<\/li>/g)].map(m => ({
  id: m[1], words: m[2], picture: find(pictures.get(m[1]) ?? "", /.+/, "picture of " + m[1]), url: find(m[0], /href="(projects\/[^"]+\/)"/, "address of " + m[1]), title: find(m[0], /<h3>(.*?)<\/h3>/, "title of " + m[1])
}));

/* Links from a page two folders down. A link inside the page itself stays as it is. */
const deeper = (html, stay = []) => html.replace(/(href|src|srcset)="([^"]+)"/g, (all, name, to) =>
  /^(https?:|mailto:|data:|#i-|#ec)/.test(to) || stay.includes(to) ? all
    : `${name}="${to === "#home" ? up : name === "srcset" ? to.split(", ").map(s => up + s).join(", ") : up + to}"`);

const top = deeper(find(home, /<header class="bar">[\s\S]*?<\/header>/, "header"), ["#contact"]).replace(`href="${up}#projects"`, `href="${up}#projects" aria-current="true"`);
const contact = deeper(find(home, /<div class="contact">[\s\S]*?\n  <\/div>/, "contact section"));
const foot = deeper(find(home, /<footer>[\s\S]*?<\/footer>/, "footer")).replace(/<a href="[^"]*">Back to top<\/a>/, '<a href="#main">Back to top</a>');
const newTab = find(home, /<p id="new-tab" hidden>.*?<\/p>/, "new tab note");
const settings = find(home, /<meta name="viewport"[\s\S]*?<meta http-equiv[^\n]*/, "page settings");
const looks = deeper(find(home, /<link rel="icon"[\s\S]*?<link rel="stylesheet"[^\n]*/, "icons and styles"));

const marked = (html, name, text) => {
  const pattern = new RegExp(`(<!-- shared:${name} -->)[\\s\\S]*?(<!-- /shared:${name} -->)`);
  if (!pattern.test(html)) throw new Error(`No shared:${name} mark`);
  return html.replace(pattern, (_, a, b) => `${a}\n${text}\n${b}`);
};
/* A small card for the end of the other pages. data-id says which scene plays on it (js/scenes.js). */
const card = p => `<li class="card" data-id="${p.id}">
      ${deeper(p.picture)}
      ${deeper(p.words).replace('class="btn main"', 'class="btn slim"').replace(/\n {4}/g, "\n  ")}
    </li>`;

function head(p, title, about) {
  const url = site + p.url, data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CreativeWork", name: title, description: about, url, image: url + "share.jpg", inLanguage: "en", author: { "@type": "Person", name: "Eduardo Cabanillas", url: site } },
      { "@type": "BreadcrumbList", itemListElement: [["Projects", site + "#projects"], [title, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }
    ]
  };
  return `<meta name="author" content="Eduardo Cabanillas">
<meta name="version" content="${version}">
${settings}
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Eduardo Cabanillas">
<meta property="og:title" content="${p.title}">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}share.jpg?v=${version}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${looks}
<link rel="stylesheet" href="${up}project.css?v=${version}">
<link rel="modulepreload" href="${up}js/app.js?v=${version}">
<script type="module" src="${up}js/project.js?v=${version}"></script>
<script type="application/ld+json">${JSON.stringify(data).replace(/&amp;/g, "&")}</script>`;
}

/* Only the icons this page uses */
function defs(html) {
  const scripts = ["app", "project", "cases", ...html.includes('id="console"') ? ["network"] : []].map(n => read(`js/${n}.js`)).join("");
  const wanted = new Set([...(html + scripts).matchAll(/#(i-[a-z]+|ec)\b/g)].map(m => m[1]));
  if (html.includes('id="console"')) for (const n of ["i-expand", "i-shrink"]) wanted.add(n);
  return `<svg class="defs" aria-hidden="true">\n${[...icons].filter(([id]) => wanted.has(id)).map(([, s]) => "  " + s).join("\n")}\n</svg>`;
}

function page(p, i) {
  const file = p.url + "index.html"; let html = read(file);
  const title = find(html, /<h1>(.*?)<\/h1>/, "h1 of " + file), about = find(html, /<meta name="description" content="([^"]+)">/, "description of " + file);
  if (title !== p.title) throw new Error(`${file}: the heading and the card have different titles`);
  const near = find(html, /data-related="([^"]+)"/, "related projects of " + file).split(" ").map(id => projects.find(q => q.id === id));
  const before = projects.at(i - 1), after = projects[(i + 1) % projects.length], turn = (q, rel, label) => `<a href="${up + q.url}" rel="${rel}"><span>${label}</span> ${q.title}</a>`;
  html = marked(html, "end", `  <section class="related">
    <h2>Related Projects</h2>
    <ul class="gallery">
    ${near.map(card).join("\n    ")}
    </ul>
  </section>
  <nav class="turn" aria-label="Previous and next project">
    ${turn(before, "prev", "Previous project")}
    ${turn(after, "next", "Next project")}
  </nav>
  <section id="contact" class="last">
    ${contact.replace(/\n/g, "\n  ")}
  </section>
</main>

${foot}
${newTab}`);
  html = marked(html, "head", head(p, title.replace(/&amp;/g, "&"), about));
  html = marked(html, "top", "");
  return [file, marked(html, "top", `<a class="skip" href="#main">Skip to content</a>\n<!-- Icons from Lucide (ISC license, see fonts/LICENSES.txt) -->\n${defs(html + top)}\n\n${top}`)];
}

/* The resume is one folder down, not two */
function resume() {
  const file = "resume/index.html", nearer = html => html.replaceAll(up, "../"), url = site + "resume/"; let html = read(file);
  const about = find(html, /<meta name="description" content="([^"]+)">/, "description of " + file);
  const bar = nearer(top).replace(' aria-current="true"', "").replace('href="../resume/"', 'href="../resume/" aria-current="page"');
  html = marked(html, "end", nearer(`  <section id="contact" class="last">
    ${contact.replace(/\n/g, "\n  ")}
  </section>
</main>

${foot}
${newTab}`));
  html = marked(html, "head", nearer(`<meta name="author" content="Eduardo Cabanillas">
<meta name="version" content="${version}">
${settings}
<link rel="canonical" href="${url}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="Eduardo Cabanillas">
<meta property="og:title" content="Resume | Eduardo Cabanillas">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${url}">
${find(home, /<meta property="og:image"[\s\S]*?<meta name="twitter:card"[^\n]*/, "sharing picture")}
${looks}
<link rel="stylesheet" href="${up}project.css?v=${version}">
<link rel="modulepreload" href="${up}js/app.js?v=${version}">
<script type="module" src="${up}js/project.js?v=${version}"></script>`));
  html = marked(html, "top", "");
  return [file, marked(html, "top", `<a class="skip" href="#main">Skip to content</a>\n<!-- Icons from Lucide (ISC license, see fonts/LICENSES.txt) -->\n${defs(html + bar)}\n\n${bar}`)];
}

/* A wrong address on this site. GitHub Pages shows this file for any address, so its links start at the top of the site. */
function lost() {
  const flat = html => html.replaceAll(`="${up}`, '="/').replaceAll(`, ${up}`, ", /"), body = `<main id="main" class="lost">
  <h1>Page Not Found</h1>
  <div class="actions"><a class="btn main" href="/#projects">View projects</a><a class="btn" href="/">Homepage</a></div>
</main>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Page not found | Eduardo Cabanillas</title>
<meta name="robots" content="noindex">
<meta name="version" content="${version}">
${settings}
${flat(looks)}
<link rel="stylesheet" href="/project.css?v=${version}">
<link rel="modulepreload" href="/js/app.js?v=${version}">
<script type="module" src="/js/project.js?v=${version}"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${defs(top)}

${flat(top).replace('href="#contact"', 'href="/#contact"').replace(' aria-current="true"', "")}

${body}

${flat(foot)}
${newTab}
</body>
</html>
`;
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...projects.map(p => p.url), "resume/"].map(u => `  <url><loc>${site}${u}</loc></url>`).join("\n")}
</urlset>
`;

const out = [...projects.map(page), resume(), ["404.html", lost()], ["sitemap.xml", sitemap]];
const old = out.filter(([file, text]) => !fs.existsSync(path.join(root, file)) || read(file) !== text).map(([file]) => file);
if (check) { if (old.length) { console.error("Out of date, run node tools/pages.js: " + old.join(", ")); process.exit(1); } console.log(`${out.length} files match index.html`); }
else { for (const [file, text] of out) if (old.includes(file)) fs.writeFileSync(path.join(root, file), text); console.log(old.length ? "Updated " + old.join(", ") : "Nothing to update"); }
