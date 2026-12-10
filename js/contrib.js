// GitHub's contribution calendar.
// GitHub's own API needs a secret key for this, which a static site can't hold, so this reads a
// free public mirror of the profile calendar and falls back to a saved copy if that is unreachable.
const API = "https://github-contributions-api.jogruber.de/v4";
const CACHE = "gh-contrib-v1";

export async function loadContributions(user) {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE) || "null");
    if (c && Date.now() - c.t < 60 * 60 * 1000) return { ...c.d, source: "cached" };
  } catch {}
  const get = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    const json = await res.json();
    return { total: json.total.lastYear, days: json.contributions.sort((a, b) => a.date.localeCompare(b.date)) };
  };
  try {
    const d = await get(`${API}/${user}?y=last`);
    try { localStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), d })); } catch {}
    return { ...d, source: "live" };
  } catch {
    return { ...(await get("assets/contributions.json")), source: "snapshot" };
  }
}

const utc = (iso) => new Date(`${iso}T00:00:00Z`);
const date = (iso, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  utc(iso).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function summarise(days) {
  let longest = 0, run = 0, active = 0, best = days[0];
  for (const d of days) {
    run = d.count ? run + 1 : 0;
    longest = Math.max(longest, run);
    if (d.count) active++;
    if (d.count > best.count) best = d;
  }
  return { longest, active, best };
}

export function renderContributions({ total, days, source }) {
  const STEP = 13, CELL = 10.5, TOP = 14;
  const lead = utc(days[0].date).getUTCDay(); // empty slots before the first day (weeks start Sunday)
  const weeks = Math.ceil((days.length + lead) / 7);

  let cells = "";
  const months = [];
  days.forEach((d, i) => {
    const week = Math.floor((i + lead) / 7), row = (i + lead) % 7;
    const label = `${d.count ? plural(d.count, "contribution") : "no contributions"} · ${date(d.date)}`;
    cells += `<rect class="cell l${d.level}" x="${week * STEP}" y="${TOP + row * STEP}" width="${CELL}" height="${CELL}" rx="2.5" style="--w:${week}" data-label="${label}"/>`;
    const name = date(d.date, { month: "short" });
    if (row === 0 && months.at(-1)?.name !== name) months.push({ name, week });
  });
  if (months[1] && months[1].week - months[0].week < 3) months.shift(); // avoid overlapping labels

  const svg = document.getElementById("contribGraph");
  svg.setAttribute("viewBox", `0 0 ${weeks * STEP + 6} ${TOP + 7 * STEP}`);
  svg.setAttribute("aria-label", `${plural(total, "GitHub contribution")} in the last 12 months`);
  svg.innerHTML = months.map((m) => `<text x="${m.week * STEP}" y="8">${m.name}</text>`).join("") + cells;

  const s = summarise(days);
  const stats = [
    [total, total === 1 ? "contribution" : "contributions"],
    [s.active, "active days"],
    [s.longest, "day longest streak"],
    [s.best.count, s.best.count ? `on my busiest day, ${date(s.best.date, { day: "numeric", month: "short" })}` : "on my busiest day"],
  ];
  document.getElementById("contribStats").innerHTML = stats
    .map(([n, label]) => `<div><b data-count="${n}">${n}</b><span>${label}</span></div>`)
    .join("");
  document.getElementById("contribSource").textContent = source === "snapshot" ? "(saved copy)" : "";

  const readout = document.getElementById("contribReadout");
  const idle = readout.textContent;
  const inspect = (e) => {
    const cell = e.target.closest(".cell");
    if (cell) readout.textContent = cell.dataset.label;
  };
  svg.addEventListener("pointerover", inspect);
  svg.addEventListener("click", inspect);
  svg.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") readout.textContent = idle; });

  // narrow screens scroll sideways: start at the most recent weeks
  const scroller = document.getElementById("contribScroll");
  scroller.scrollLeft = scroller.scrollWidth;

  // light the cells up week by week once the card is on screen
  const card = document.getElementById("contrib");
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    card.classList.add("in");
    io.disconnect();
  }, { threshold: 0.25 }).observe(card);
}
