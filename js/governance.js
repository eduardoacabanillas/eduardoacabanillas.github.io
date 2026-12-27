/* The two case studies: the buttons that change the part on show, and the two sets of risk ratings in the governance one.
   Without this file every part is open, one below the other. */
const press = (buttons, on) => buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === on));

export function folder(box) {
  const bar = box.querySelector(".views"), buttons = [...bar.children], panels = [...box.querySelectorAll(".panel")];
  const show = n => { press(buttons, n); panels.forEach((p, i) => p.hidden = i !== n); };
  buttons.forEach((b, i) => {
    b.setAttribute("aria-controls", panels[i].id);
    b.onclick = () => { show(i); b.scrollIntoView({ block: "nearest", inline: "center" }); };
  });
  const risks = panels[0], when = risks.querySelector(".switch");
  if (when) { const sets = [...when.children]; sets.forEach((b, i) => b.onclick = () => { press(sets, i); risks.classList.toggle("after", i === 1); }); when.hidden = false; }
  bar.hidden = false;
  show(0);
}
