/* The network case study: a map of two networks that can be zoomed, moved and picked apart, and the panel beside it.
   The words are in index.html. This file only knows where each device stands and which devices are connected.
   Most icons are from Lucide (ISC license, see fonts/LICENSES.txt). */
const NS = "http://www.w3.org/2000/svg", $ = id => document.getElementById(id);
const s = (tag, attr = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in attr) e.setAttribute(k, attr[k]); e.append(...kids); return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Devices: icon and the name on the map (one or two lines, and the name in the old network) ---------- */
const wall = "<path d='M12 9v1.260M16 3v5.460M21 9.120V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5.750M3 15h7M3 9h12.140M8 15v6M8 3v6'/><path d='M22 17.500c0 2.500-1.750 3.750-3.830 4.470a.5.5 0 0 1-.33 0c-2.090-.72-3.840-1.970-3.840-4.470V14a.5.5 0 0 1 .5-.5c1 0 2.250-.6 3.120-1.360a.6.6 0 0 1 .76 0c.88.77 2.120 1.360 3.120 1.360a.5.5 0 0 1 .5.5z'/>";
const box = "<rect x='1.500' y='6' width='21' height='12' rx='2'/><path d='M6 10.300h9M13 8.300l2 2-2 2M18 14h-9M11 12l-2 2 2 2'/>";
const gear = {
  customer: ["<path d='m2.050 2.050 1.100-.03a1 1 0 0 1 1 .82l2.700 14.340A1 1 0 0 0 7.830 18H18M4.560 5h16.440a1 1 0 0 1 .98 1.200l-1.030 6.230A2 2 0 0 1 18.960 14H6.250'/><circle cx='18' cy='20' r='2'/><circle cx='8' cy='20' r='2'/>", "Customers"],
  remote: ["<path d='M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8'/><path d='M3 10a2 2 0 0 1 .71-1.530l7-6a2 2 0 0 1 2.580 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/>", "Remote staff"],
  sites: ["<path d='M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11'/><path d='M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.130-1.800l7.950-3.970a2 2 0 0 1 1.840 0l7.950 3.970A2 2 0 0 1 22 8zM6 13h12M6 17h12'/>", "Four warehouses"],
  offsite: ["<path d='M12 13v8M5 16.750A7 7 0 1 1 15.710 9h1.790a4.500 4.500 0 0 1 1.500 8.740M9 16l3-3 3 3'/>", "Offsite backup"],
  internet: ["<circle cx='12' cy='12' r='10'/><path d='M12 2a14.500 14.500 0 0 0 0 20 14.500 14.500 0 0 0 0-20M2 12h20'/>", "Internet"],
  fw1: [wall, "Firewall A", "Old firewall"], fw2: [wall, "Firewall B"],
  waf: ["<path d='M20 13c0 5-3.500 7.500-7.660 8.950a1 1 0 0 1-.67 0C7.500 20.500 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.500-1.200 6.240-2.720a1.170 1.170 0 0 1 1.520 0C14.510 3.810 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4'/>", "Web app firewall"],
  web: ["<rect x='2' y='4' width='20' height='16' rx='2'/><path d='M14 4v4M18 4v4M2 8h20'/>", "Order website"],
  vpn: ["<path d='M15.690 15A14.500 14.500 0 0 1 12 22a14.500 14.500 0 0 1 0-20 10 10 0 1 0 9.540 13M2 12h8.500M20 6V4a2 2 0 1 0-4 0v2'/><rect width='8' height='5' x='14' y='6' rx='1'/>", "VPN gateway"],
  core1: [box, "Core switch A", "Old core switch"], core2: [box, "Core switch B"], access: [box, "Access switches"],
  wifi: ["<path d='M12 20h.01M2 8.820a15 15 0 0 1 20 0M5 12.860a10 10 0 0 1 14 0M8.500 16.430a5 5 0 0 1 7 0'/>", "Wireless"],
  guest: ["<rect x='6' y='2' width='12' height='20' rx='2'/><path d='M12 18h.01'/>", "Guests"],
  scanners: ["<path d='M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 7v10M12 7v10M17 7v10'/>", "Scanners"],
  laptops: ["<path d='M18 5a2 2 0 0 1 2 2v8.530a2 2 0 0 0 .21.900l1.070 2.120a1 1 0 0 1-.9 1.450H3.620a1 1 0 0 1-.9-1.450l1.070-2.120A2 2 0 0 0 4 15.530V7a2 2 0 0 1 2-2zM20 16H4'/>", "Workstations"],
  freezer: ["<path d='m10 20-1.250-2.500L6 18M10 4 8.750 6.500 6 6M10.590 15H10M2 12h6.500L10 9M20 14.540a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0zM4 10l1.500 2L4 14M7 21l3-6-1.500-3M7 3l3 6h2'/>", "Freezer controls"],
  app: ["<rect width='20' height='8' x='2' y='2' rx='2'/><rect width='20' height='8' x='2' y='14' rx='2'/><path d='M6 6h.01M6 18h.01M10 6h.01M10 18h.01'/>", "Applications"],
  db: ["<ellipse cx='12' cy='5' rx='9' ry='3'/><path d='M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0'/>", "Databases"],
  id: ["<path d='M12 10a2 2 0 0 0-2 2c0 1.020-.1 2.510-.26 4M14 13.120c0 2.380 0 6.380-1 8.880M17.290 21.020c.12-.6.43-2.300.5-3.020M2 12a10 10 0 0 1 18-6M2 16h.01M21.800 16c.2-2 .13-5.350 0-6M5 19.500C5.500 18 6 15 6 12a6 6 0 0 1 .34-2M8.650 22c.21-.66.45-1.320.57-2M9 6.800a6 6 0 0 1 9 5.200v2'/>", "Identity"],
  backup: ["<path d='M12 13v8M20 8v11a2 2 0 0 1-2 2h-2M4 8v11a2 2 0 0 0 2 2h2M9 16l3-3 3 3'/><rect x='2' y='3' width='20' height='5' rx='1'/>", "Backups"],
  siem: ["<path d='M22 12h-2.480a2 2 0 0 0-1.930 1.460l-2.350 8.360a.25.25 0 0 1-.48 0L9.240 2.180a.25.25 0 0 0-.48 0l-2.350 8.360A2 2 0 0 1 4.490 12H2'/>", "Monitoring"],
  ids: ["<path d='M19.070 4.930A10 10 0 0 0 6.990 3.340M4 6h.01M2.290 9.620a10 10 0 1 0 19.020-1.270M16.240 7.760a6 6 0 1 0-8.010 8.910M12 18h.01M17.990 11.660a6 6 0 0 1-2.220 5.010M13.410 10.590l5.660-5.660'/><circle cx='12' cy='12' r='2'/>", "IDS/IPS sensor"],
  jump: ["<path d='m7 11 2-2-2-2M11 13h4'/><rect width='18' height='18' x='3' y='3' rx='2'/>", "Admin host"]
};
const vlans = { guest: 140, scanners: 120, laptops: 110, freezer: 130, app: 210, db: 220, id: 230, backup: 240 };
const rows = [["guest", "scanners", "laptops", "freezer"], ["app", "db", "id", "backup"]], oldRow = [["guest", "scanners", "laptops", "freezer"], ["app", "db", "web", "backup"]];

/* ---------- Two drawings of each network: wide, and tall for a phone ----------
   A link is written "a b via": from a, along the turns in via, to b. "y400 x90" means go to height 400, then across to 90. */
function wide(tall) {
  const [E, N, F, C, S] = tall ? [48, 132, 250, 398, 590] : [38, 111, 207, 329, 492], h = tall ? 40 : 30, w = tall ? 53 : 52, c = i => 69.250 + i * 114.500;
  const under = F + h + 8, bus = C + h + (tall ? 46 : 40), low = C + h + 10, trunk = C + h + 24, zone = tall ? 28 : 26;
  const outside = { customer: [c(1), E], remote: [c(2), E], sites: [c(5), E], internet: [470, N] };
  const line = (ids, k = 0) => Object.fromEntries(ids.map((id, i) => [id, [c(i + k), S]])), edge = [c(2) + 57.250, c(4) + 57.250];
  return {
    size: [940, S + h + (tall ? 36 : 32)], card: [w, h], band: [458, tall ? 21 : 16],
    fresh: {
      at: { ...outside, offsite: [c(6), E], vpn: [c(0), F], web: [c(1), F], waf: [c(2), F], fw1: [c(3), F], fw2: [c(4), F], siem: [c(6), F], jump: [c(7), F], wifi: [c(.5), C], access: [c(2), C], core1: [c(3), C], core2: [c(4), C], ids: [c(6), C], ...line(rows[0]), ...line(rows[1], 4) },
      zones: [["dmz", 12, F - h - zone, 343, 2 * h + zone + 18, "DMZ, VLAN 30"], ["ops", 699, F - h - zone, 229, 2 * h + zone + 18, "Security, VLANs 10 and 20"], ...[...rows[0], ...rows[1]].map((id, i) => [i < 4 ? "dev" : "srv", c(i) - 56, S - h - 5, 112, 2 * h + zone + 2, "VLAN " + vlans[id]])],
      links: [...outer, "offsite internet", "internet fw1", `internet fw2 x${c(4)}`, "fw1 fw2", "fw1 waf", "waf web", `web fw1 y${under} x${edge[0]} y${F}`, `vpn fw1 y${under} x${edge[0]} y${F}`, "fw2 siem", `jump fw2 y${under} x${edge[1]} y${F}`,
        "fw1 core1", "fw2 core2", "fw1 core2", "fw2 core1", "core1 core2", "core1 access", `core2 access y${low} x${c(2)}`, "access wifi", "core2 ids mirror", "ids siem", `wifi guest y${bus} x${c(0)}`, `wifi scanners y${bus} x${c(1)}`, "access laptops", `access freezer y${bus} x${c(3)}`,
        ...rows[1].map((id, i) => `core2 ${id} y${bus} x${c(i + 4)}`), `core1 app y${trunk} x${c(4)}`]
    },
    past: {
      at: { ...outside, fw1: [470, F], core1: [470, C], wifi: [c(.5), C], ...line(oldRow[0]), ...line(oldRow[1], 4) },
      zones: [["flat", 12, C - h - zone - 4, 916, S + 2 * h - C + zone + 14, "One network, 10.50.0.0/16"]],
      links: [...outer, "internet fw1", "fw1 core1", "core1 wifi", `wifi guest y${bus} x${c(0)}`, `wifi scanners y${bus} x${c(1)}`, ...[...oldRow[0].slice(2), ...oldRow[1]].map((id, i) => `core1 ${id} y${bus} x${c(i + 2)}`)]
    }
  };
}
const outer = ["customer internet", "remote internet", "sites internet"];
function narrow() {
  const p = i => 46 + i * 86.667, x = 176, w = 40, h = 29;
  const outside = { customer: [p(0), 35], remote: [p(1), 35], sites: [p(2), 35], internet: [176, 100] };
  const grid = both => Object.fromEntries(both.flatMap((r, n) => r.map((id, i) => [id, [p(i), n ? 688 : 562]])));
  return {
    size: [352, 742], card: [w, h], band: [172, 15],
    fresh: {
      at: { ...outside, offsite: [p(3), 35], waf: [p(0), 190], web: [p(0), 272], vpn: [p(0), 354], fw1: [p(1), 190], fw2: [p(2), 190], jump: [p(3), 190], siem: [p(3), 272], ids: [p(3), 354], core1: [p(1), 354], core2: [p(2), 354], wifi: [89, 446], access: [p(2), 446], ...grid(rows) },
      zones: [["dmz", 3, 134, 86, 255, "DMZ VLAN 30"], ["ops", 263, 134, 86, 173, "VLANs 10, 20"], ...rows.flatMap((r, n) => r.map((id, i) => [n ? "srv" : "dev", p(i) - 42.500, n ? 656 : 530, 85, 80, "VLAN " + vlans[id]]))],
      links: [...outer, "offsite internet", `internet fw1 x${p(1)}`, `internet fw2 x${p(2)}`, "fw1 fw2", "fw1 waf", "waf web", "web fw1 x89.400 y190", "vpn fw1 x89.400 y190", "siem fw2 x262.700 y190", "fw2 jump", "fw1 core1", "fw2 core2", "fw1 core2", "fw2 core1", "core1 core2", "core2 access", `core1 access y400 x${p(2)}`, "access wifi", "core2 ids mirror", "ids siem",
        `wifi guest y498 x${p(0)}`, `wifi scanners y498 x${p(1)}`, "access laptops", `access freezer y498 x${p(3)}`, ...rows[1].map((id, i) => `core2 ${id} x${x} y618 x${p(i)}`), `core1 app x${x} y618 x${p(0)}`]
    },
    past: {
      at: { ...outside, fw1: [x, 190], core1: [x, 320], wifi: [89, 446], ...grid(oldRow) },
      zones: [["flat", 3, 256, 346, 480, "One network, 10.50.0.0/16"]],
      links: [...outer, "internet fw1", "fw1 core1", "core1 wifi y392 x89", `wifi guest y498 x${p(0)}`, `wifi scanners y498 x${p(1)}`, ...oldRow[0].slice(2).map((id, i) => `core1 ${id} y498 x${p(i + 2)}`), ...oldRow[1].map((id, i) => `core1 ${id} y618 x${p(i)}`)]
    }
  };
}

/* The corners of a link, and a line through corners with soft turns */
function corners(link, at) {
  const [a, b, ...via] = link.split(" "), list = [[...at[a]]];
  for (const v of via) if (v !== "mirror") { const [x, y] = list.at(-1); list.push(v[0] === "x" ? [+v.slice(1), y] : [x, +v.slice(1)]); }
  if (b === "internet" || a === "internet" && !via.length) list.push([at[a === "internet" ? b : a][0], at.internet[1]]);
  if (a === "internet") { list[0] = [list.at(-1)[0], at.internet[1]]; list.length = 1; }
  if (b !== "internet") list.push([...at[b]]);
  return list;
}
function draw(list, r = 7) {
  const p = list.filter((q, i) => !i || Math.hypot(q[0] - list[i - 1][0], q[1] - list[i - 1][1]) > .5);
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    if (!c) { d += `L${b}`; break; }
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, l1 / 2, l2 / 2), to = (q, l) => [b[0] + (q[0] - b[0]) / l * k, b[1] + (q[1] - b[1]) / l * k];
    d += `L${to(a, l1)}Q${b} ${to(c, l2)}`;
  }
  return d;
}

export function createNetwork(root, { animate, still, near }) {
  const full = document.createElement("dialog"), map = $("net-map"), side = $("net-side"), say = $("net-say"), more = $("net-more");
  const panes = [...side.querySelectorAll(".pane")], tabs = [...side.querySelector(".views").children], flows = [...$("net-flows").children], when = [...$("net-when").children];
  const cases = [...side.querySelectorAll(".flow-case")], units = [...side.querySelectorAll(".unit")], swaps = [...side.querySelectorAll(".swap li")], risks = [...side.querySelectorAll("#net-risks .beats li")], dots = [...side.querySelectorAll(".heat b")];
  const press = (all, on) => all.forEach((b, i) => b.setAttribute("aria-pressed", i === on));
  const status = document.createElement("p"); status.className = "hide"; status.setAttribute("role", "status"); root.append(status);
  let old = false, plan = null, shape = "", flow = -1, picked = "", risk = -1, change = -1;
  const net = () => old ? plan.past : plan.fresh, name = id => old && gear[id][2] || gear[id][1];

  /* ---------- The drawing ---------- */
  const world = s("g", { class: "world" }), back = s("g"), trail = s("g", { class: "trail" }), idle = s("g", { class: "idle" }), front = s("g"), flags = s("g", { class: "flags" }), pulse = s("circle", { class: "pulse", r: 5 });
  world.append(back, idle, trail, pulse, front, flags);
  const svg = s("svg", { role: "group", "aria-label": "Network map. Use the arrow keys to move between devices." }, world);
  map.append(svg);
  const nodes = {};
  for (const id in gear) {
    const g = s("g", { class: "node", role: "button", tabindex: -1, "data-id": id }), icon = s("g", { class: "icon" });
    icon.innerHTML = gear[id][0]; g.append(s("rect"), icon, s("text")); front.append(g); nodes[id] = g;
    g.onclick = () => { if (!dragged) { select(id); g.focus({ preventScroll: true }); } };
  }
  let ghosts = [];
  function build() {
    const [W, H] = plan.size, [w, h] = plan.card;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); map.dataset.shape = shape;
    back.replaceChildren(); idle.replaceChildren(); ghosts = [];
    for (const [cls, one] of [["fresh", plan.fresh], ["past", plan.past]]) {
      const g = s("g", { class: "net-" + cls });
      for (const [tone, x, y, zw, zh, label] of one.zones) g.append(s("rect", { class: "zone " + tone, x, y, width: zw, height: zh, rx: 4 }), Object.assign(s("text", /dev|srv/.test(tone) ? { class: "zone-name low " + tone, x: x + zw / 2, y: y + zh - (shape === "narrow" ? 7 : 8) } : { class: "zone-name " + tone, x: x + 9, y: y + (shape === "narrow" ? 15 : shape === "tall" ? 20 : 17) }), { textContent: label }));
      for (const link of one.links) { const line = s("path", { class: "wire" + (link.endsWith("mirror") ? " mirror" : ""), d: draw(corners(link, one.at)) }); g.append(line); }
      back.append(g);
      const quiet = s("g", { class: "net-" + cls });
      for (const link of one.links.filter((_, i) => i % 3 === 0)) { const d = s("circle", { r: 1.800 }), line = s("path", { d: draw(corners(link, one.at)) }); quiet.append(d); ghosts.push({ d, line, long: line.getTotalLength(), old: cls === "past", from: ghosts.length * .37 % 1 }); }
      idle.append(quiet);
    }
    for (const id in nodes) {
      const g = nodes[id], [rect, icon, text] = g.children, web = id === "internet", [bw, bh] = web ? plan.band : [w, h];
      for (const [k, v] of Object.entries({ x: -bw, y: -bh, width: bw * 2, height: bh * 2, rx: 4 })) rect.setAttribute(k, v);
      const z = shape === "narrow" ? .83 : shape === "tall" ? 1.150 : 1;
      icon.setAttribute("transform", web ? `translate(${shape === "tall" ? -58 : -50} ${-9 * z}) scale(${.75 * z})` : `translate(${-12 * z} ${-h + (shape === "tall" ? 9 : shape === "narrow" ? 5 : 8)}) scale(${z})`);
    }
    settle();
  }
  /* Puts every device where it belongs in the network on show */
  function settle() {
    const at = net().at, h = plan.card[1];
    for (const id in nodes) {
      const g = nodes[id], here = id in at, [x, y] = at[id] || plan.fresh.at[id], text = g.lastChild, two = shape !== "wide" && id !== "internet", words = name(id).split(" ");
      g.style.transform = `translate(${x}px,${y}px)`;
      g.classList.toggle("gone", !here);
      g.setAttribute("aria-label", name(id)); g.setAttribute("aria-hidden", !here);
      const lines = two && words.length > 1 ? [words.slice(0, words.length > 2 ? 2 : 1).join(" "), words.slice(words.length > 2 ? 2 : 1).join(" ")] : [name(id)];
      const gap = shape === "tall" ? 17 : 13, base = id === "internet" ? (shape === "tall" ? 6 : 5) : shape === "wide" ? h - 9 : h - (shape === "tall" ? 9 : 7) - (lines.length > 1 ? gap : gap / 2);
      text.replaceChildren(...lines.map((t, i) => Object.assign(s("tspan", { x: id === "internet" ? 8 : 0, y: base + i * gap }), { textContent: t })));
    }
    root.classList.toggle("old", old);
    rove(picked in at ? picked : "fw1");
    list();
  }

  /* ---------- Zoom and move ---------- */
  const view = { k: 1, x: 0, y: 0 };
  /* The full-screen map on a phone starts at full width, from the top */
  const home = () => { const [W, H] = plan.size, k = full.open ? clamp(map.clientWidth / map.clientHeight / (W / H), 1, 4) : 1; return k < 1.150 ? { k: 1, x: 0, y: 0 } : { k, x: W * (1 - k) / 2, y: 0 }; };
  let dragged = false;
  function place(smooth) {
    const [W, H] = plan.size;
    view.k = clamp(view.k, 1, 4); view.x = clamp(view.x, W * (1 - view.k), 0); view.y = clamp(view.y, H * (1 - view.k), 0);
    world.classList.toggle("glide", !!smooth);
    world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.k})`;
    map.classList.toggle("zoomed", view.k > 1.001);
    tool("out").disabled = view.k <= 1.001; tool("in").disabled = view.k >= 3.999;
    const h = home(); tool("reset").disabled = Math.abs(view.k - h.k) + Math.abs(view.x - h.x) + Math.abs(view.y - h.y) < .01;
  }
  const tool = name => root.querySelector(`[data-do="${name}"]`);
  const point = e => { const m = svg.getScreenCTM(); return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d]; };
  function zoom(by, [x, y] = plan.size.map(v => v / 2), smooth = true) {
    const k = clamp(view.k * by, 1, 4), r = k / view.k;
    view.x = x - (x - view.x) * r; view.y = y - (y - view.y) * r; view.k = k; place(smooth);
  }
  const reset = () => { Object.assign(view, home()); place(true); };
  /* Brings a device into view when the map is zoomed in */
  function reach(id) {
    if (view.k <= 1.001 || !net().at[id]) return;
    const [W, H] = plan.size, [x, y] = net().at[id];
    view.x = W / 2 - x * view.k; view.y = H / 2 - y * view.k; place(true);
  }
  tool("in").onclick = () => zoom(1.500); tool("out").onclick = () => zoom(1 / 1.500); tool("reset").onclick = reset;
  const fingers = new Map(); let start = null;
  svg.addEventListener("pointerdown", e => { if (e.button) return; fingers.set(e.pointerId, point(e)); dragged = false; start = { x: view.x, y: view.y, k: view.k, from: point(e), far: spread() }; });
  const spread = () => { const [a, b] = [...fingers.values()]; return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0; };
  svg.addEventListener("pointermove", e => {
    if (!fingers.has(e.pointerId) || !start) return;
    const now = point(e); fingers.set(e.pointerId, now);
    if (fingers.size > 1) { const far = spread(), [a, b] = [...fingers.values()]; if (start.far) zoom(far / start.far, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], false); start = { ...start, far, x: view.x, y: view.y, from: now }; dragged = true; return; }
    const dx = now[0] - start.from[0], dy = now[1] - start.from[1];
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    if (view.k <= 1.001) return;
    if (!dragged) { dragged = true; svg.setPointerCapture(e.pointerId); map.classList.add("moving"); }
    view.x = start.x + dx; view.y = start.y + dy; place();
  });
  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, e => { if (!fingers.delete(e.pointerId)) return; map.classList.remove("moving"); start = null; setTimeout(() => dragged = false); });
  svg.addEventListener("wheel", e => { if (!e.ctrlKey && !e.metaKey && !full.open) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), point(e), false); }, { passive: false });
  svg.addEventListener("dblclick", e => { if (!e.target.closest(".node")) zoom(1.800, point(e)); });

  /* ---------- The keyboard: one stop for the whole map, arrows between devices ---------- */
  function rove(id) { for (const k in nodes) nodes[k].setAttribute("tabindex", k === id ? 0 : -1); }
  svg.addEventListener("keydown", e => {
    const id = e.target.closest?.(".node")?.dataset.id, dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+" || e.key === "=") zoom(1.500); else if (e.key === "-") zoom(1 / 1.500); else if (e.key === "0") reset();
    else if (id && (e.key === "Enter" || e.key === " ")) select(id);
    else if (id && dir) {
      const at = net().at, [x, y] = at[id];
      let best = null, low = 1e9;
      for (const k in at) { const dx = at[k][0] - x, dy = at[k][1] - y, on = dx * dir[0] + dy * dir[1], off = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]); if (k !== id && on > 8 && on + off * 2.200 < low) { low = on + off * 2.200; best = k; } }
      if (best) { rove(best); nodes[best].focus({ preventScroll: true }); reach(best); }
    } else return;
    e.preventDefault();
  });

  /* ---------- Marks on the map ---------- */
  function light(ids) { map.classList.toggle("focus", ids.length > 0); for (const id in nodes) { nodes[id].classList.toggle("lit", ids.includes(id)); } }
  function flag(all) {
    flags.replaceChildren(); const count = {}, at = net().at, [w, h] = plan.card, r = shape === "narrow" ? 7.500 : shape === "tall" ? 11 : 9;
    for (const [id, text, tone] of all.reverse()) {
      if (!at[id]) continue;
      const n = count[id] = (count[id] ?? -1) + 1, [bw, bh] = id === "internet" ? [54, plan.band[1]] : [w, h];
      flags.append(s("g", { class: "flag " + tone, transform: `translate(${at[id][0] + bw - r * 1.100 - n * r * 2.200} ${at[id][1] - bh + r * .4})` }, s("circle", { r }), Object.assign(s("text", { y: r * .42 }), { textContent: text })));
    }
  }
  const ids = li => li.dataset[old ? "old" : "new"].split(" ");

  /* ---------- The panel ---------- */
  let tab = 0;
  function show(n) {
    tab = n; press(tabs, n); panes.forEach((p, i) => p.classList.toggle("on", i === n));
    for (const g of Object.values(nodes)) g.classList.remove("on");
    if (n !== 2) stop();
    if (n === 0) { mark(); caption(change < 0 ? "Pick a device, a change or a traffic scenario." : swaps[change].querySelector(old ? ".was" : ".then").lastChild.textContent); }
    if (n === 1) { flag([]); select(picked || "fw1", true); }
    if (n === 2) { light([]); flag([]); if (flow < 0) flow = 0; run(flow); }
    if (n === 3) rate();
  }
  tabs.forEach((b, i) => b.onclick = () => show(i));
  const caption = (text, tone = "", details = false) => { say.textContent = text; say.className = tone; more.hidden = !details; };
  more.onclick = () => side.scrollIntoView({ block: "start" });

  /* Changes */
  swaps.forEach((li, i) => { const h = li.firstElementChild, b = document.createElement("button"); b.type = "button"; b.textContent = h.textContent; h.replaceChildren(b); b.onclick = () => { change = change === i ? -1 : i; show(0); if (change >= 0) reach(ids(li)[0]); }; });
  function mark() {
    panes[0].querySelector("h4").textContent = old ? "What is wrong" : "What changes";
    flag(swaps.flatMap((li, i) => change >= 0 && change !== i ? [] : ids(li).map(id => [id, i + 1, old ? "bad" : "good"])));
    swaps.forEach((li, i) => { li.classList.toggle("on", i === change); li.querySelector("button").setAttribute("aria-pressed", i === change); });
    light(change < 0 ? [] : ids(swaps[change]));
  }

  /* Components: the picker lists the devices of the network on show */
  const label = document.createElement("label"), pick = document.createElement("select"); label.append("Component", pick); label.className = "pick";
  panes[1].querySelector("h4").after(label);
  const unit = id => units.find(u => u.dataset.id.split(" ").includes(id));
  function list() { pick.replaceChildren(...Object.keys(net().at).map(id => new Option(name(id), id))); if (picked in net().at) pick.value = picked; }
  pick.onchange = () => select(pick.value);
  function select(id, quiet) {
    if (!net().at[id]) id = "fw1";
    picked = id; pick.value = id; rove(id);
    if (tab !== 1) { tab = 1; press(tabs, 1); panes.forEach((p, i) => p.classList.toggle("on", i === 1)); flag([]); }
    stop(); light([id]);
    for (const k in nodes) { nodes[k].classList.toggle("on", k === id); nodes[k].setAttribute("aria-pressed", k === id); }
    const u = unit(id); units.forEach(x => x.hidden = x !== u);
    u.querySelector("h5").textContent = old ? name(id) : gear[u.dataset.id.split(" ")[0]] && u.dataset.id.includes(" ") ? u.dataset.name : name(id);
    caption(`${name(id)}: ${u.querySelector(old && u.querySelector(".was") ? ".was dd" : "dd").textContent}`, "", true);
    if (!quiet) reach(id);
  }
  units.forEach(u => u.dataset.name = u.querySelector("h5").textContent);

  /* Risks: the ratings today belong to the old network, the ratings after the plan to the new one */
  const levels = [...$("net-levels").children], groups = ["", "crit", "high", "mod", "low"]; let level = 0;
  const band = li => li.querySelector(old ? ".rate .was" : ".rate .then").classList[1];
  risks.forEach((li, i) => {
    const h = li.querySelector("h5"), b = document.createElement("button"), facts = li.querySelector(".finding"), go = document.createElement("button");
    b.type = go.type = "button"; b.textContent = h.textContent; h.replaceChildren(b); facts.id = "net-risk-" + (i + 1); b.setAttribute("aria-controls", facts.id);
    go.className = "text to-map"; go.textContent = "Show on the map"; go.onclick = () => { map.scrollIntoView({ block: "center" }); nodes[ids(li)[0]].focus({ preventScroll: true }); }; facts.append(go);
    b.onclick = () => { risk = risk === i ? -1 : i; rate(); if (risk >= 0) reach(ids(li)[0]); };
    dots[i].onclick = () => { risk = i; rate(); reach(ids(li)[0]); };
  });
  levels.forEach((b, i) => { b.onclick = () => { level = i; rate(); }; });
  function rate() {
    const shown = risks.map(li => !level || band(li) === groups[level]);
    levels.forEach((b, i) => { const n = i ? risks.filter(li => band(li) === groups[i]).length : risks.length; b.textContent = `${b.dataset.word ??= b.textContent} ${n}`; b.disabled = !n; });
    if (level && !shown.some(Boolean)) { level = 0; shown.fill(true); }
    if (risk >= 0 && !shown[risk]) risk = -1;
    press(levels, level);
    const seen = {};
    dots.forEach((d, i) => {
      const l = +d.dataset[old ? "l" : "l2"], v = +d.dataset[old ? "i" : "i2"], key = l + "," + v, n = seen[key] = (seen[key] ?? -1) + 1, twins = dots.filter(q => q.dataset[old ? "l" : "l2"] == l && q.dataset[old ? "i" : "i2"] == v).length;
      d.style.left = `${l * 20 - 10 + (twins > 1 ? (n - (twins - 1) / 2) * (twins > 2 ? 6 : 8.500) : 0)}%`; d.style.top = `${110 - v * 20}%`;
      d.classList.toggle("on", i === risk); d.classList.toggle("off", !shown[i]);
    });
    risks.forEach((li, i) => { li.hidden = !shown[i]; li.classList.toggle("on", i === risk); li.querySelector("button").setAttribute("aria-expanded", i === risk); });
    flag(risks.flatMap((li, i) => shown[i] && (risk < 0 || risk === i) ? ids(li).slice(0, risk < 0 ? 1 : 9).map(id => [id, i + 1, band(li)]) : []));
    light(risk < 0 ? [] : ids(risks[risk]));
    caption(risk < 0 ? (old ? "Ratings today. Pick a risk to see where it is." : "Expected ratings after the plan. Pick a risk to see what answers it.") : `${risks[risk].querySelector("button").textContent}: ${risks[risk].querySelector(".finding p").textContent}`, "", risk >= 0);
  }

  /* ---------- Traffic ---------- */
  const again = document.createElement("button"); again.type = "button"; again.className = "btn slim"; again.textContent = "Play again"; again.onclick = () => run(flow); panes[2].append(again);
  let film = null;
  function path(list) {
    const { at, links } = net(), all = [];
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]], hit = links.find(l => l.startsWith(`${a} ${b}`) && /^( |$)/.test(l.slice(a.length + b.length + 1))), back = !hit && links.find(l => l.startsWith(`${b} ${a}`) && /^( |$)/.test(l.slice(a.length + b.length + 1)));
      if (!hit && !back) throw new Error(`No link between ${a} and ${b}`);
      const c = corners(hit || back, at); all.push(...(hit ? c : c.reverse()));
    }
    return all;
  }
  function stop() { film = null; trail.replaceChildren(); pulse.classList.remove("on"); press(flows, -1); for (const g of Object.values(nodes)) g.classList.remove("ok", "look", "no", "down"); cases.forEach(c => c.querySelectorAll("li").forEach(li => li.classList.remove("on"))); }
  /* Plays one scenario. With reduced or paused motion the whole path is there at once. */
  function run(i, quiet) {
    stop(); flow = i; press(flows, i);
    cases.forEach((c, n) => c.hidden = n !== i);
    const part = cases[i].querySelector(old ? ".was" : ".then"), [w, h] = plan.card;
    const steps = [...part.querySelectorAll("li")].map(li => {
      const list = li.dataset.path.split(" "), tone = li.className.split(" ")[0], line = s("path", { class: tone, d: draw(path(list)) });
      trail.append(line);
      let long = line.getTotalLength();
      if (tone === "no" && list.length > 1) { const [x, y] = net().at[list.at(-1)]; for (let q; long > 0 && (q = line.getPointAtLength(long)) && Math.abs(q.x - x) < w + 9 && Math.abs(q.y - y) < h + 9;) long -= 2; }
      line.style.strokeDasharray = `0 ${line.getTotalLength() + 9}`;
      return { li, list, tone, line, long };
    });
    film = { steps, n: 0, t: -.35, verdict: part.querySelector(".outcome"), quiet };
    pulse.setAttribute("class", "pulse"); caption(steps[0].li.lastChild.textContent, steps[0].tone);
    begin(steps[0]); wake();
  }
  /* When the map is zoomed in, it follows the traffic */
  const begin = st => { reach(st.list.at(-1)); st.li.classList.add("on"); caption(st.li.lastChild.textContent, st.tone); nodes[st.list[0]].classList.add(st.tone); };
  function end(st) {
    st.line.style.strokeDasharray = `${st.long} 9999`;
    const last = nodes[st.list.at(-1)]; last.classList.remove("ok", "look", "no"); last.classList.add(st.tone);
    if (st.tone === "no") { const q = st.line.getPointAtLength(st.long), r = shape === "narrow" ? 7 : 9; trail.append(s("g", { class: "stop", transform: `translate(${q.x} ${q.y})` }, s("circle", { r }), s("path", { d: `M${-r * .36} ${-r * .36}l${r * .72} ${r * .72}M${r * .36} ${-r * .36}l${-r * .72} ${r * .72}` }))); }
  }
  function finish() {
    const { verdict } = film; caption(verdict.textContent, verdict.className.split(" ")[1], true);
    pulse.classList.remove("on"); if (!film.quiet) status.textContent = verdict.textContent; film = null;
  }
  const wake = animate(map, (clock, gap) => {
    const calm = still();
    for (const g of ghosts) if (g.old === old) { const q = g.line.getPointAtLength(((clock * 34 / g.long + g.from) % 1) * g.long); g.d.setAttribute("cx", q.x); g.d.setAttribute("cy", q.y); }
    if (!film) return;
    if (calm) { trail.querySelectorAll(".stop").forEach(x => x.remove()); for (const st of film.steps) { st.li.classList.add("on"); end(st); } finish(); return; }
    const st = film.steps[film.n], fast = shape === "narrow" ? 190 : 330; film.t += gap / 1000;
    const far = Math.max(0, film.t) * fast;
    if (far < st.long) { const q = st.line.getPointAtLength(far); st.line.style.strokeDasharray = `${far} 9999`; pulse.setAttribute("cx", q.x); pulse.setAttribute("cy", q.y); pulse.setAttribute("class", "pulse on " + st.tone); return; }
    if (!st.over) { st.over = true; end(st); pulse.classList.remove("on"); }
    /* Time to read the step before the next one starts */
    if (film.t < st.long / fast + 1.150) return;
    if (++film.n < film.steps.length) { film.t = 0; begin(film.steps[film.n]); } else finish();
  });
  flows.forEach((b, i) => b.onclick = () => { if (tab !== 2) { tab = 2; press(tabs, 2); panes.forEach((p, n) => p.classList.toggle("on", n === 2)); flag([]); light([]); for (const g of Object.values(nodes)) g.classList.remove("on"); } run(i); b.scrollIntoView({ block: "nearest", inline: "center" }); });

  /* ---------- The old and the new network ---------- */
  when.forEach((b, i) => b.onclick = () => {
    if (old === !i) return;
    old = !i; press(when, i); settle(); wake();
    if (tab === 2) run(flow); else show(tab);
  });

  /* ---------- The expanded map: the same console, moved into a full-screen dialog ---------- */
  const gap = document.createElement("div"); full.className = "net net-full"; full.setAttribute("aria-label", "Network map"); document.body.append(full);
  const big = tool("expand"), use = big.querySelector("use");
  const titled = (text, icon) => { big.dataset.tip = text; big.setAttribute("aria-label", text); use.setAttribute("href", "#i-" + icon); };
  big.onclick = () => {
    if (full.open) return full.close();
    gap.style.height = root.offsetHeight + "px"; root.before(gap); full.append(root); full.showModal(); titled("Close the expanded map", "shrink"); reset(); fit(); big.focus({ preventScroll: true });
  };
  full.addEventListener("close", () => { gap.replaceWith(root); titled("Expand the map", "expand"); reset(); fit(); big.focus({ preventScroll: true }); });

  /* ---------- Size ---------- */
  function fit() {
    const w = map.clientWidth, next = w < 560 ? "narrow" : w < 800 ? "tall" : "wide";
    if (!w || next === shape) return;
    shape = next; plan = next === "narrow" ? narrow() : wide(next === "tall"); build(); reset();
    if (film || tab === 2) run(Math.max(flow, 0), true); else show(tab);
  }
  new ResizeObserver(fit).observe(map); fit();
  press(flows, -1); cases.forEach((c, i) => c.hidden = i > 0);
  /* The first scenario plays once when the map comes into view, next to the list of changes */
  near(map, () => { if (tab === 0 && change < 0 && flow < 0) run(0, true); }, "0px 0px -35% 0px");
  root.classList.add("ready");
}
