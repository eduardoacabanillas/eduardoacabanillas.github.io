/* The two sets of risk ratings on the governance page: today, and after the plan.
   Without this file both ratings of every risk are shown. */
export function ratings(box) {
  const when = box.querySelector(".switch"), sets = [...when.children];
  sets.forEach((b, i) => b.onclick = () => { sets.forEach((s, n) => s.setAttribute("aria-pressed", n === i)); box.classList.toggle("after", i === 1); });
  when.hidden = false;
}
