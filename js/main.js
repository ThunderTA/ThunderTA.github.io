import { profile, experience, pipeline, filters, projects, githubFallback } from "./data.js";
import { createScene, SHAPE_LABELS } from "./scene.js";
import { loadContributions, renderContributions, summarise } from "./contrib.js";
import { initCursor } from "./cursor.js";
import { initDemo, loadModel, classify } from "./classifier.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasGsap = typeof window.gsap !== "undefined";
if (reduced || !hasGsap) document.documentElement.classList.add("reduced");

const ACCENTS = ["#5cf2ff", "#b46cff", "#c6ff4a", "#ff7ac6", "#ffb35c", "#7f8cff", "#8b91a8"];
const ICONS = {
  github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17 4.7 18 5 18 5c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6c.5-.9 1.6-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.5v6.2zM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zM7.1 20.5H3.5V9h3.6v11.5zM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
};

// ─── scene ───────────────────────────────────────────
let scene = { setTheme() {}, setShape() {}, focusCluster() {}, nudge() {} };
try {
  scene = createScene($("#scene"), { reduced, theme: document.documentElement.dataset.theme });
} catch (err) {
  console.warn("WebGL unavailable, continuing without 3D:", err);
}

// ─── day / night ─────────────────────────────────────
const root = document.documentElement;
const themeBtn = $("#themeBtn");
function syncThemeUi() {
  const day = root.dataset.theme === "day";
  themeBtn.setAttribute("aria-checked", String(day));
  themeBtn.title = day ? "Switch to night" : "Switch to day";
  $('meta[name="theme-color"]').content = day ? "#f4f5fb" : "#07080d";
}
function setTheme(theme) {
  if (theme === root.dataset.theme) return;
  const apply = () => {
    root.dataset.theme = theme;
    scene.setTheme(theme);
    syncThemeUi();
    try { localStorage.setItem("theme", theme); } catch {}
  };
  if (!document.startViewTransition || reduced) return apply();
  const r = themeBtn.getBoundingClientRect();
  root.style.setProperty("--wipe-x", `${r.left + r.width / 2}px`);
  root.style.setProperty("--wipe-y", `${r.top + r.height / 2}px`);
  document.startViewTransition(apply);
}
themeBtn.addEventListener("click", () => setTheme(root.dataset.theme === "day" ? "night" : "day"));
syncThemeUi();

// ─── render content ──────────────────────────────────
function renderHero() {
  $("#heroStatus").textContent = profile.status;
  $("#heroTag").textContent = profile.tagline;
  const [first, ...rest] = profile.name.split(" ");
  $("#heroFirst").textContent = first;
  $("#heroLast").textContent = rest.join(" ");
  $("#year").textContent = new Date().getFullYear();
}

function renderAbout() {
  $("#aboutText").innerHTML = profile.about.map((p) => `<p>${esc(p)}</p>`).join("");
  const e = profile.education;
  $("#eduCard").innerHTML = `
    <span class="tag">// education</span>
    <h4>${esc(e.degree)}</h4>
    <p>${esc(e.school)}</p>
    <p class="mono small">${esc(e.period)} · ${esc(profile.location)}</p>
    <div class="progress">
      <div class="progress-label"><span>degree.progress</span><span id="eduPct">0%</span></div>
      <div class="bar"><i id="eduBar"></i></div>
      <div class="progress-label" style="margin-top:8px"><span>semester 7/8 done</span><span>final sem →</span></div>
    </div>`;
  $("#experience").innerHTML = experience
    .map(
      (x) => `
      <li class="xp reveal">
        <span class="xp__period mono">${esc(x.period)}</span>
        <div>
          <h4>${esc(x.role)} <span>@ ${esc(x.org)}</span></h4>
          <ul>${x.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
        </div>
      </li>`
    )
    .join("");
  $("#stats").innerHTML = profile.stats
    .map((s) => `<div class="stat reveal"><b data-count="${s.value}" data-suffix="${esc(s.suffix)}">0${esc(s.suffix)}</b><span>${esc(s.label)}</span></div>`)
    .join("");
}

function renderPipeline() {
  $("#pipeline").innerHTML = pipeline
    .map(
      (st, i) => `
      <div class="card stage reveal" data-stage="${i}" style="--c:${ACCENTS[i]}" tabindex="0">
        <span class="stage__num">stage_${st.stage}</span>
        <h3>${esc(st.name)}</h3>
        <p>${esc(st.blurb)}</p>
        <div class="chips">${st.skills.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
      </div>`
    )
    .join("");
  // cluster colours in the 3D scene follow ACCENTS order → match stage order
  $$(".stage").forEach((el) => {
    const k = +el.dataset.stage;
    const on = () => scene.focusCluster(k);
    const off = () => scene.focusCluster(-1);
    el.addEventListener("pointerenter", on);
    el.addEventListener("pointerleave", off);
    el.addEventListener("focus", on);
    el.addEventListener("blur", off);
  });
}

function renderProjects() {
  const count = (id) => (id === "all" ? projects.length : projects.filter((p) => p.tags.includes(id)).length);
  $("#filters").innerHTML = filters
    .filter((f) => count(f.id) > 0)
    .map((f, i) => `<button class="filter${i === 0 ? " active" : ""}" role="tab" aria-selected="${i === 0}" data-filter="${f.id}">${esc(f.label)}<sup>${count(f.id)}</sup></button>`)
    .join("");

  $("#grid").innerHTML = projects
    .map(
      (p) => `
      <button class="card pcard" data-id="${p.id}" data-tags="${p.tags.join(" ")}" style="--accent:${p.accent}" aria-label="Open ${esc(p.title)} case study">
        <div class="pcard__top"><b>${esc(p.context)}</b><span>${esc(p.year)}</span></div>
        <h3>${esc(p.title)}</h3>
        <h4>${esc(p.subtitle)}</h4>
        <p>${esc(p.summary)}</p>
        <div class="chips">${p.stack.slice(0, 5).map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
        <span class="pcard__go" aria-hidden="true">→</span>
      </button>`
    )
    .join("");

  $("#filters").addEventListener("click", (e) => {
    const btn = e.target.closest(".filter");
    if (!btn) return;
    applyFilter(btn.dataset.filter);
  });

  $$(".pcard").forEach((card) => {
    card.addEventListener("click", () => openProject(card.dataset.id));
    if (reduced) return;
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", `${x * 100}%`);
      card.style.setProperty("--my", `${y * 100}%`);
      card.style.transform = `rotateY(${(x - 0.5) * 10}deg) rotateX(${(0.5 - y) * 10}deg)`;
    });
    card.addEventListener("pointerleave", () => (card.style.transform = ""));
  });
}

function applyFilter(id) {
  $$(".filter").forEach((b) => {
    const on = b.dataset.filter === id;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on);
  });
  const shown = [];
  $$(".pcard").forEach((c) => {
    const match = id === "all" || c.dataset.tags.split(" ").includes(id);
    c.classList.toggle("hide", !match);
    if (match) shown.push(c);
  });
  if (hasGsap && !reduced) gsap.fromTo(shown, { opacity: 0, y: 24, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.07, ease: "power3.out" });
  scene.nudge(40);
}

// ─── modal ───────────────────────────────────────────
let lastFocus = null;
function openProject(id) {
  const p = projects.find((x) => x.id === id || x.title.toLowerCase() === String(id).toLowerCase());
  if (!p) return false;
  lastFocus = document.activeElement;
  const links = [
    p.links.demo && `<a class="btn btn--primary" href="${esc(p.links.demo)}" data-close>Try it live ↓</a>`,
    p.links.live && `<a class="btn btn--primary" href="${esc(p.links.live)}" target="_blank" rel="noopener">Live demo ↗</a>`,
    p.links.code && `<a class="btn btn--ghost" href="${esc(p.links.code)}" target="_blank" rel="noopener">${ICONS.github.replace("<svg", '<svg width="18" height="18"')} Source</a>`,
  ].filter(Boolean);
  $(".modal__panel").style.setProperty("--accent", p.accent);
  $("#modalBody").innerHTML = `
    <span class="m-ctx">${esc(p.context)} · ${esc(p.year)}</span>
    <h2 class="m-title" id="modalTitle">${esc(p.title)}</h2>
    <p class="m-sub">${esc(p.subtitle)}</p>
    <p>${esc(p.summary)}</p>
    <div class="m-label">The problem</div>
    <p style="margin:0;color:var(--text-2)">${esc(p.problem)}</p>
    <div class="m-label">What I built</div>
    <ul class="m-list">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
    ${p.metrics.length ? `<div class="m-label">By the numbers</div><div class="m-metrics">${p.metrics.map((m) => `<div class="m-metric"><b>${esc(m.v)}</b><span>${esc(m.k)}</span></div>`).join("")}</div>` : ""}
    ${p.stack.length ? `<div class="m-label">Stack</div><div class="chips">${p.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>` : ""}
    ${links.length ? `<div class="m-links">${links.join("")}</div>` : `<p class="mono muted small" style="margin-top:30px">Not publicly available. Happy to walk through it in an interview.</p>`}`;
  const modal = $("#modal");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("locked");
  $(".modal__panel").scrollTop = 0;
  setTimeout(() => $(".modal__close").focus(), 50);
  return true;
}
function closeModal() {
  const modal = $("#modal");
  if (!modal.classList.contains("open")) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
  lastFocus?.focus?.({ preventScroll: true });
}
$("#modal").addEventListener("click", (e) => e.target.closest("[data-close]") && closeModal());

// ─── contact ─────────────────────────────────────────
function renderContact() {
  const L = profile.links;
  const items = [
    L.email && `<a class="btn btn--primary magnetic" href="mailto:${esc(L.email)}">${ICONS.mail} ${esc(L.email)}</a>`,
    L.linkedin && `<a class="btn btn--ghost magnetic" href="${esc(L.linkedin)}" target="_blank" rel="noopener">${ICONS.linkedin} LinkedIn</a>`,
    L.github && `<a class="btn btn--ghost magnetic" href="${esc(L.github)}" target="_blank" rel="noopener">${ICONS.github} GitHub</a>`,
    L.resume && `<a class="btn btn--ghost magnetic" href="${esc(L.resume)}" target="_blank" rel="noopener">${ICONS.doc} Résumé</a>`,
  ].filter(Boolean);
  $("#contactLinks").innerHTML = items.join("");
}

// ─── GitHub live stats ───────────────────────────────
const GH_CACHE = "gh-cache-v1";
async function loadGitHub() {
  const user = profile.links.githubUser;
  let data = null, source = "live";
  try {
    const cached = JSON.parse(localStorage.getItem(GH_CACHE) || "null");
    if (cached && Date.now() - cached.t < 60 * 60 * 1000) { data = cached.d; source = "cached"; }
  } catch {}
  if (!data) {
    try {
      const get = (u) => fetch(`https://api.github.com/${u}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
      const [u, repos] = await Promise.all([get(`users/${user}`), get(`users/${user}/repos?per_page=100&sort=pushed`)]);
      const own = repos.filter((r) => !r.fork);
      const langs = {};
      const per = await Promise.all(own.map((r) => get(`repos/${user}/${r.name}/languages`).catch(() => ({}))));
      per.forEach((l) => Object.entries(l).forEach(([k, v]) => (langs[k] = (langs[k] || 0) + v)));
      data = {
        login: u.login, avatar_url: u.avatar_url, html_url: u.html_url,
        public_repos: u.public_repos, followers: u.followers, created_at: u.created_at,
        stars: own.reduce((s, r) => s + r.stargazers_count, 0),
        languages: langs,
        repos: own.map((r) => ({ name: r.name, language: r.language, pushed_at: r.pushed_at, html_url: r.html_url })),
      };
      try { localStorage.setItem(GH_CACHE, JSON.stringify({ t: Date.now(), d: data })); } catch {}
    } catch (err) {
      data = { ...githubFallback, login: user, html_url: profile.links.github, avatar_url: `https://github.com/${user}.png`, stars: 0 };
      source = "snapshot";
    }
  }
  renderGitHub(data, source);
  return data;
}

let ghData = null;
function renderGitHub(d, source) {
  ghData = d;
  $("#ghSource").textContent = { live: "● live", cached: "● cached <1h", snapshot: "○ offline snapshot" }[source];
  const years = ((Date.now() - new Date(d.created_at)) / (365.25 * 864e5)).toFixed(1);
  const totalBytes = Object.values(d.languages).reduce((a, b) => a + b, 0) || 1;
  const langs = Object.entries(d.languages).sort((a, b) => b[1] - a[1]);
  const top = langs.slice(0, 5);
  const rest = langs.slice(5).reduce((s, [, v]) => s + v, 0);
  if (rest) top.push(["Other", rest]);

  $("#ghStats").innerHTML = `
    <div class="gh__user">
      <img src="${esc(d.avatar_url)}" alt="" loading="lazy" />
      <div><b>${esc(profile.name)}</b><a href="${esc(d.html_url)}" target="_blank" rel="noopener">@${esc(d.login)} ↗</a></div>
    </div>
    <div class="gh__nums">
      <div><b data-count="${d.public_repos}">0</b><span>public repos</span></div>
      <div><b data-count="${langs.length}">0</b><span>languages</span></div>
      <div><b>${Math.round(totalBytes / 1024)}<small style="font-size:14px">KB</small></b><span>of code</span></div>
      <div><b>${years}</b><span>yrs on GitHub</span></div>
    </div>`;

  // donut
  const R = 46, C = 2 * Math.PI * R;
  let offset = 0;
  $("#donut").innerHTML = top
    .map(([name, v], i) => {
      const len = (v / totalBytes) * C;
      const seg = `<circle r="${R}" cx="60" cy="60" stroke="${ACCENTS[i]}" stroke-dasharray="${Math.max(len - 1.5, 0.5)} ${C}" stroke-dashoffset="${-offset}" data-i="${i}" data-label="${esc(name)} ${((v / totalBytes) * 100).toFixed(1)}%"></circle>`;
      offset += len;
      return seg;
    })
    .join("");
  $("#legend").innerHTML = top
    .map(([name, v], i) => `<li data-i="${i}" data-label="${esc(name)} ${((v / totalBytes) * 100).toFixed(1)}%"><i style="background:${ACCENTS[i]}"></i>${esc(name)}<em>${((v / totalBytes) * 100).toFixed(1)}%</em></li>`)
    .join("");
  const hl = (i) => $$("#donut circle").forEach((c) => { c.classList.toggle("dim", i !== null && c.dataset.i !== i); c.classList.toggle("hot", c.dataset.i === i); });
  $$("#legend li, #donut circle").forEach((el) => {
    el.addEventListener("pointerenter", () => hl(el.dataset.i));
    el.addEventListener("pointerleave", () => hl(null));
  });

  const langColor = Object.fromEntries(top.map(([n], i) => [n, ACCENTS[i]]));
  $("#timeline").innerHTML = d.repos
    .slice()
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, 6)
    .map((r) => `<li><a href="${esc(r.html_url)}" target="_blank" rel="noopener">
        <span class="tdot" style="background:${langColor[r.language] || "#8b91a8"}"></span>
        <span class="tname">${esc(r.name)}</span>
        <span class="tdate">${timeAgo(r.pushed_at)}</span></a></li>`)
    .join("");
  countUp($$("#ghStats [data-count]"));
  refreshScroll();
}

let contrib = null;
async function showContributions() {
  try {
    contrib = await loadContributions(profile.links.githubUser);
    renderContributions(contrib);
    refreshScroll();
  } catch (err) {
    console.warn("Contribution calendar unavailable:", err);
    $("#contrib").hidden = true;
  }
}

// async content (GitHub data, web fonts) changes page height → recompute trigger positions
function refreshScroll() {
  if (hasGsap && window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
}
document.fonts?.ready.then(refreshScroll);
window.addEventListener("load", refreshScroll);

function timeAgo(iso) {
  const days = Math.floor((Date.now() - new Date(iso)) / 864e5);
  if (days < 1) return "today";
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${(days / 365).toFixed(1)}y ago`;
}

function countUp(els) {
  els.forEach((el) => {
    const end = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    if (!hasGsap || reduced) { el.textContent = end + suffix; return; }
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.6, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v) + suffix) });
  });
}

// ─── typed roles ─────────────────────────────────────
function typeRoles() {
  const el = $("#typed");
  if (reduced) { el.textContent = profile.roles[0]; return; }
  let r = 0, i = 0, del = false;
  (function step() {
    const word = profile.roles[r];
    i += del ? -1 : 1;
    el.textContent = word.slice(0, i);
    let wait = del ? 35 : 70;
    if (!del && i === word.length) { del = true; wait = 1800; }
    else if (del && i === 0) { del = false; r = (r + 1) % profile.roles.length; wait = 300; }
    setTimeout(step, wait);
  })();
}

// ─── boot sequence ───────────────────────────────────
function boot() {
  return new Promise((resolve) => {
    const el = $("#boot");
    if (reduced || sessionStorage.getItem("booted")) { el.classList.add("done"); return resolve(); }
    const lines = [
      ['<span class="hl">$</span> python aahan.py', 0],
      ["loading weights ............ ", '<span class="ok">ok</span>'],
      ["initialising embeddings .... ", '<span class="ok">ok</span>'],
      ["compiling personality ...... ", '<span class="ok">ok</span>'],
      ['<span class="hl">></span> model.fit(future)', 0],
    ];
    const log = $("#bootLog");
    let i = 0;
    (function next() {
      if (i >= lines.length) {
        setTimeout(() => { el.classList.add("done"); try { sessionStorage.setItem("booted", 1); } catch {} resolve(); }, 260);
        return;
      }
      const [a, b] = lines[i++];
      log.innerHTML += a + (b || "") + "\n";
      setTimeout(next, 170);
    })();
  });
}

// ─── scroll + motion ─────────────────────────────────
function setupScroll() {
  const nav = $("#nav");
  const shapeLabel = $("#shapeName");
  const sections = $$("section[data-shape]");

  const activate = (sec) => {
    scene.setShape(sec.dataset.shape);
    shapeLabel.textContent = SHAPE_LABELS[sec.dataset.shape];
    $$(".nav__links a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${sec.id}`));
  };

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    sections.forEach((sec) =>
      ScrollTrigger.create({ trigger: sec, start: "top 55%", end: "bottom 55%", onToggle: (s) => s.isActive && activate(sec) })
    );
    ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate: (s) => { scene.nudge(Math.abs(s.getVelocity()) / 400); nav.classList.toggle("scrolled", s.scroll() > 40); },
    });

    if (!reduced) {
      ScrollTrigger.batch(".reveal", {
        start: "top 92%",
        once: true,
        // cap the total stagger so a deep-linked load doesn't queue the whole page behind the hero
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, stagger: Math.min(0.08, 0.5 / els.length), ease: "power3.out", overwrite: true }),
      });
      ScrollTrigger.create({
        trigger: "#about", start: "top 60%", once: true,
        onEnter: () => {
          countUp($$("#stats [data-count]"));
          const o = { v: 0 };
          gsap.to(o, { v: 87.5, duration: 1.8, ease: "power2.out", onUpdate: () => { $("#eduBar").style.width = o.v + "%"; $("#eduPct").textContent = o.v.toFixed(1) + "%"; } });
        },
      });
      // hero parallax out
      gsap.to(".hero__inner", { yPercent: -18, opacity: 0.2, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });
    } else {
      countUp($$("#stats [data-count]"));
      $("#eduBar").style.width = "87.5%"; $("#eduPct").textContent = "87.5%";
    }
  } else {
    // minimal fallback without GSAP
    const io = new IntersectionObserver((ents) => ents.forEach((e) => e.isIntersecting && activate(e.target)), { rootMargin: "-45% 0px -45% 0px" });
    sections.forEach((s) => io.observe(s));
    window.addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 40));
    countUp($$("#stats [data-count]"));
    $("#eduBar").style.width = "87.5%"; $("#eduPct").textContent = "87.5%";
  }
}

function heroIntro() {
  if (!hasGsap || reduced) return;
  const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
  tl.from(".hero__title .word", { yPercent: 115, duration: 1.2, stagger: 0.12 })
    .from([".hero .eyebrow", ".hero__role", ".hero__tag", ".hero__cta", ".hero__hint"], { opacity: 0, y: 24, duration: 0.9, stagger: 0.08 }, "-=0.8");
}

function magnetic() {
  if (reduced || window.matchMedia("(hover: none)").matches) return;
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest?.(".magnetic");
    $$(".magnetic").forEach((m) => { if (m !== el) m.style.transform = ""; });
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    el.style.transform = `translate(${x * 0.18}px, ${y * 0.3}px)`;
  });
}

// smooth in-page anchor links (done in JS so ScrollTrigger measurements stay exact)
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const target = document.querySelector(a.getAttribute("href"));
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  history.replaceState(null, "", a.getAttribute("href"));
});

// ─── terminal ────────────────────────────────────────
const term = $("#term"), out = $("#termOut"), input = $("#termInput");
const cmdHistory = [];
let hIdx = 0;
const print = (html = "") => { out.insertAdjacentHTML("beforeend", html + "\n"); out.scrollTop = out.scrollHeight; };
const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text ?? href)}</a>`;

const commands = {
  help: {
    d: "list commands",
    run() {
      print('<span class="m">available commands:</span>');
      Object.entries(commands).filter(([, c]) => c.d).forEach(([k, c]) => print(`  <span class="c">${k.padEnd(14)}</span>${esc(c.d)}`));
      print('<span class="m">tip: ↑/↓ for history, tab to autocomplete.</span>');
    },
  },
  whoami: { d: "who is this?", run: () => print(`<span class="l">${esc(profile.name)}</span>, ${esc(profile.role)}\n${esc(profile.tagline)}`) },
  about: { d: "the longer version", run: () => profile.about.forEach((p) => print(esc(p) + "\n")) },
  education: { d: "where I study", run: () => { const e = profile.education; print(`${esc(e.degree)}\n<span class="m">${esc(e.school)} · ${esc(e.period)}</span>\n[<span class="l">${"█".repeat(14)}</span>${"░".repeat(2)}] 87.5% · final semester\n<span class="m">speaks:</span> ${profile.languages.map(esc).join(" · ")}`); } },
  experience: {
    d: "where I've worked",
    run: () => experience.forEach((x) => {
      print(`<span class="l">${esc(x.role)}</span> @ <span class="c">${esc(x.org)}</span> <span class="m">(${esc(x.period)})</span>`);
      x.points.forEach((p) => print(`  <span class="v">▹</span> ${esc(p)}`));
      print("");
    }),
  },
  skills: {
    d: "my stack as a pipeline",
    run: () => pipeline.forEach((s) => print(`<span class="v">[${s.stage}] ${esc(s.name.padEnd(9))}</span> ${s.skills.map(esc).join(" · ")}`)),
  },
  projects: {
    d: "list projects",
    run() {
      projects.forEach((p, i) => print(`  <span class="c">${i + 1}</span>  <span class="l">${esc(p.title.padEnd(12))}</span>${esc(p.subtitle)} <span class="m">(${esc(p.year)})</span>`));
      print('<span class="m">→ type</span> open &lt;number|name&gt; <span class="m">for the case study</span>');
    },
  },
  open: {
    d: "open a project, e.g. `open 1`",
    run(arg) {
      if (!arg) return print('<span class="p">usage: open &lt;number|name&gt;</span>');
      const p = projects[+arg - 1] || projects.find((x) => x.id === arg.toLowerCase() || x.title.toLowerCase() === arg.toLowerCase());
      if (!p) return print(`<span class="p">no project "${esc(arg)}". try</span> projects`);
      print(`<span class="m">opening ${esc(p.title)}…</span>`);
      toggleTerm(false);
      openProject(p.id);
    },
  },
  github: {
    d: "live GitHub stats",
    run() {
      if (!ghData) return print('<span class="m">still fetching… try again in a sec.</span>');
      const langs = Object.entries(ghData.languages).sort((a, b) => b[1] - a[1]);
      const tot = langs.reduce((s, [, v]) => s + v, 0) || 1;
      print(`<span class="l">@${esc(ghData.login)}</span> · ${ghData.public_repos} public repos · ${link(ghData.html_url)}`);
      langs.slice(0, 5).forEach(([n, v]) => {
        const pct = v / tot;
        print(`  ${esc(n.padEnd(11))} <span class="c">${"▇".repeat(Math.max(1, Math.round(pct * 30)))}</span> ${(pct * 100).toFixed(1)}%`);
      });
    },
  },
  contributions: {
    d: "my GitHub activity",
    run() {
      if (!contrib) return print('<span class="m">still fetching… try again in a sec.</span>');
      const s = summarise(contrib.days);
      const weekly = []; // one bar per week, newest on the right
      for (let end = contrib.days.length; end > 0 && weekly.length < 26; end -= 7)
        weekly.unshift(contrib.days.slice(Math.max(0, end - 7), end).reduce((sum, d) => sum + d.count, 0));
      const max = Math.max(1, ...weekly);
      print(`<span class="l">${contrib.total}</span> contributions in 12 months · ${s.active} active days · longest streak ${s.longest}d`);
      print(`  <span class="c">${weekly.map((n) => (n ? "▂▃▄▅▆▇█"[Math.ceil((n / max) * 7) - 1] : "▁")).join("")}</span>  <span class="m">last 26 weeks</span>`);
    },
  },
  theme: {
    d: "switch day / night",
    run(arg) {
      const next = arg || (root.dataset.theme === "day" ? "night" : "day");
      if (next !== "day" && next !== "night") return print('<span class="m">usage: theme [day|night]</span>');
      setTheme(next);
      print(`<span class="l">✓</span> ${next} mode`);
    },
  },
  classify: {
    d: "sort a headline, e.g. `classify stocks fall`",
    async run(arg) {
      if (!arg) return print('<span class="m">usage: classify &lt;news headline&gt;</span>');
      let model;
      try { model = await loadModel(); } catch { return print('<span class="p">the model didn\'t load. try again.</span>'); }
      const r = classify(model, arg);
      if (!r) return print('<span class="m">I don\'t know any of those words yet.</span>');
      model.labels.forEach((label, i) => print(`  ${i === r.best ? '<span class="l">▸</span>' : " "} ${label.padEnd(9)} <span class="c">${"▇".repeat(Math.max(1, Math.round(r.probs[i] * 24)))}</span> ${(r.probs[i] * 100).toFixed(1)}%`));
    },
  },
  contact: {
    d: "ways to reach me",
    run() {
      const L = profile.links;
      if (L.email) print(`  email     ${link("mailto:" + L.email, L.email)}`);
      if (L.linkedin) print(`  linkedin  ${link(L.linkedin)}`);
      if (L.github) print(`  github    ${link(L.github)}`);
    },
  },
  resume: { d: "grab my résumé", run: () => (profile.links.resume ? (window.open(profile.links.resume, "_blank"), print("opening résumé…")) : print('<span class="m">résumé coming soon. try</span> contact')) },
  goto: {
    d: "scroll to a section",
    run(arg) {
      const id = { home: "hero", stack: "skills" }[arg] || arg;
      const el = id && document.getElementById(id);
      if (!el) return print('<span class="m">sections:</span> home about stack projects github contact');
      toggleTerm(false);
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    },
  },
  morph: {
    d: "morph the 3D model",
    run(arg) {
      if (!SHAPE_LABELS[arg]) return print(`<span class="m">shapes:</span> ${Object.keys(SHAPE_LABELS).join(" ")}`);
      scene.setShape(arg);
      $("#shapeName").textContent = SHAPE_LABELS[arg];
      print(`<span class="l">✓</span> model reshaped → ${SHAPE_LABELS[arg]} <span class="m">(scrolling will change it back)</span>`);
    },
  },
  neofetch: {
    d: "system info, but it's me",
    run() {
      const art = [
        "    ▄▀▀▀▄   ", "   █  ●  █  ", "   █ ▀▀▀ █  ", "    ▀▄▄▄▀   ", "   ▄█████▄  ", "  ███████▄█ ",
      ];
      const info = [
        `<span class="l">aahan</span>@<span class="l">portfolio</span>`,
        `<span class="c">role</span>     ${esc(profile.role)}`,
        `<span class="c">uptime</span>   7 semesters, 1 to go`,
        `<span class="c">kernel</span>   python 3.13 + caffeine`,
        `<span class="c">shell</span>    fastapi · react · pytorch`,
        `<span class="c">status</span>   open to work ●`,
      ];
      art.forEach((a, i) => print(`<span class="v">${a}</span>  ${info[i] || ""}`));
    },
  },
  ls: { run: () => print('<span class="c">about.md</span>  <span class="c">skills.yaml</span>  <span class="v">projects/</span>  <span class="l">resume.pdf</span>  <span class="m">.secrets</span>') },
  cat: {
    run(arg) {
      if (arg === "about.md") return commands.about.run();
      if (arg === "skills.yaml") return commands.skills.run();
      if (arg === "resume.pdf") return commands.resume.run();
      if (arg === ".secrets") return print("🤫 I actually enjoy writing documentation.");
      print(`cat: ${esc(arg || "")}: no such file`);
    },
  },
  sudo: {
    run(arg) {
      if ((arg || "").includes("hire")) { print('<span class="l">[sudo] permission granted ✓</span> excellent decision. redirecting to contact…'); setTimeout(() => commands.goto.run("contact"), 900); }
      else print('<span class="p">nice try.</span> <span class="m">hint: sudo hire-aahan</span>');
    },
  },
  clear: { d: "clear the screen", run: () => (out.innerHTML = "") },
  exit: { d: "close the terminal", run: () => toggleTerm(false) },
};

function runCommand(raw) {
  const line = raw.trim();
  print(`<span class="l">aahan@portfolio:~$</span> ${esc(line)}`);
  if (!line) return;
  cmdHistory.push(line); hIdx = cmdHistory.length;
  const [cmd, ...args] = line.split(/\s+/);
  const c = commands[cmd.toLowerCase()];
  if (c) c.run(args.join(" "));
  else print(`<span class="p">command not found: ${esc(cmd)}</span>. type <span class="c">help</span>`);
}

let termBooted = false;
function toggleTerm(force) {
  const open = force ?? !term.classList.contains("open");
  term.classList.toggle("open", open);
  term.setAttribute("aria-hidden", String(!open));
  if (open) {
    if (!termBooted) {
      termBooted = true;
      print(`<span class="v">aahan-os v1.0</span> <span class="m">· last login: ${new Date().toDateString()}</span>`);
      print(`welcome! type <span class="c">help</span> to see what I can do, or try <span class="c">neofetch</span>.\n`);
    }
    setTimeout(() => input.focus(), 60);
  } else input.blur();
}

$("#termForm").addEventListener("submit", (e) => { e.preventDefault(); runCommand(input.value); input.value = ""; });
input.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" && cmdHistory.length) { hIdx = Math.max(0, hIdx - 1); input.value = cmdHistory[hIdx]; e.preventDefault(); }
  else if (e.key === "ArrowDown") { hIdx = Math.min(cmdHistory.length, hIdx + 1); input.value = cmdHistory[hIdx] || ""; e.preventDefault(); }
  else if (e.key === "Tab") {
    e.preventDefault();
    const m = Object.keys(commands).filter((k) => k.startsWith(input.value.trim()));
    if (m.length === 1) input.value = m[0] + " ";
    else if (m.length > 1) print(`<span class="m">${m.join("  ")}</span>`);
  }
});
$("#termBtn").addEventListener("click", () => toggleTerm());
$("#termClose").addEventListener("click", () => toggleTerm(false));
term.addEventListener("click", (e) => { if (!e.target.closest("a") && !window.getSelection().toString()) input.focus(); });

document.addEventListener("keydown", (e) => {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement !== input;
  if (e.key === "`" && !typing) { e.preventDefault(); toggleTerm(); }
  else if (e.key === "Escape") { if ($("#modal").classList.contains("open")) closeModal(); else toggleTerm(false); }
});

// ─── go ──────────────────────────────────────────────
renderHero();
renderAbout();
renderPipeline();
renderProjects();
renderContact();
typeRoles();
magnetic();
loadGitHub();
showContributions();
initCursor({ reduced });
initDemo({ onResult: () => scene.nudge(25) });
boot().then(() => { setupScroll(); heroIntro(); });
