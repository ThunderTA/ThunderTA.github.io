// A cursor drawn like an object detector: a point that tracks the mouse, and a bounding box
// that locks on to whatever can be clicked or inspected and labels it.
const TARGETS = "a, button, .stage, .legend li, .donut circle, .cell";
const IDLE = 34; // size of the box when nothing is locked

// decorative "confidence score", stable per target
const score = (s) => (0.9 + ([...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 10) / 100).toFixed(2);

function describe(t) {
  // calendar days and languages carry real data, so they get no made-up score
  if (t.dataset.label) return t.dataset.label;
  let name = "link";
  if (t.matches(".pcard")) name = `project: ${t.dataset.id}`;
  else if (t.matches(".stage")) name = `cluster: ${t.querySelector("h3").textContent.toLowerCase()}`;
  else if (t.matches(".filter")) name = "filter";
  else if (t.matches(".theme-switch")) name = "day/night";
  else if (t.matches('[href^="mailto:"]')) name = "email";
  else if (t.matches(".btn, button")) name = "button";
  else if (t.matches('[target="_blank"]')) name = "link ↗";
  return `${name} ${score(name + t.textContent.trim())}`;
}

export function initCursor({ reduced = false } = {}) {
  // mouse and trackpad only: touch screens have no cursor to replace
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const root = document.documentElement;
  const el = document.createElement("div");
  el.className = "cursor";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<div class="cursor__box"><i></i><i></i><i></i><i></i><span class="cursor__label"></span></div><div class="cursor__dot"></div>';
  document.body.append(el);
  const [box, dot] = el.children;
  const label = box.lastElementChild;

  let mx = 0, my = 0, raf = 0;
  const now = { x: 0, y: 0, w: IDLE, h: IDLE };

  function frame() {
    // asked every frame so the box stays right through scrolling, tilting cards and popups
    const under = document.elementFromPoint(mx, my);
    const target = under?.closest(TARGETS);
    const goal = { x: mx - IDLE / 2, y: my - IDLE / 2, w: IDLE, h: IDLE };
    if (target) {
      const r = target.getBoundingClientRect();
      const pad = target.matches(".cell") ? 3 : 6;
      Object.assign(goal, { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 });
      const text = describe(target);
      if (label.textContent !== text) label.textContent = text;
      label.classList.toggle("below", goal.y < 26);
      label.classList.toggle("right", goal.x + label.offsetWidth > window.innerWidth - 8);
    }
    el.classList.toggle("locked", !!target);
    el.classList.toggle("typing", !!under?.matches("input, textarea"));
    el.classList.toggle("dark", !!under?.closest(".term"));

    const k = reduced ? 1 : 0.28;
    for (const key in now) now[key] += (goal[key] - now[key]) * k;
    box.style.translate = `${now.x}px ${now.y}px`;
    box.style.width = `${now.w}px`;
    box.style.height = `${now.h}px`;
    raf = requestAnimationFrame(frame);
  }

  function hide() {
    el.classList.remove("on");
    cancelAnimationFrame(raf);
    raf = 0;
  }

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    mx = e.clientX;
    my = e.clientY;
    dot.style.translate = `${mx}px ${my}px`;
    if (!raf) {
      Object.assign(now, { x: mx - IDLE / 2, y: my - IDLE / 2, w: IDLE, h: IDLE });
      raf = requestAnimationFrame(frame);
    }
    root.classList.add("has-cursor"); // only hide the system cursor once ours is on screen
    el.classList.add("on");
  }, { passive: true });
  window.addEventListener("pointerout", (e) => { if (!e.relatedTarget) hide(); });
  window.addEventListener("blur", hide);

  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") return;
    // a click can land somewhere new without a move first (e.g. after switching windows)
    mx = e.clientX;
    my = e.clientY;
    dot.style.translate = `${mx}px ${my}px`;
    el.classList.add("down");
    if (reduced) return;
    const ping = document.createElement("span");
    ping.className = "cursor__ping";
    ping.style.translate = `${e.clientX}px ${e.clientY}px`;
    ping.addEventListener("animationend", () => ping.remove());
    el.append(ping);
  });
  window.addEventListener("pointerup", () => el.classList.remove("down"));
}
