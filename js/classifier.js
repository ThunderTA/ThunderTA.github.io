// NewsRankAI in the browser: TF-IDF + logistic regression, exported by scripts/train_news_model.py.
// The maths here mirrors scikit-learn's TfidfVectorizer and predict_proba.
let pending = null;

export const prepare = (m) => ({ ...m, index: new Map(m.words.map((w, i) => [w, i])) });

export function loadModel() {
  pending ??= fetch("assets/news-model.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`model ${r.status}`))))
    .then(prepare)
    .catch((err) => { pending = null; throw err; }); // let the next attempt retry
  return pending;
}

export function classify(model, text) {
  // tokens of 2+ word characters; stop words were never in the vocabulary, so they drop out here
  const counts = new Map();
  for (const token of text.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) ?? []) {
    const i = model.index.get(token);
    if (i !== undefined) counts.set(i, (counts.get(i) ?? 0) + 1);
  }
  if (!counts.size) return null; // nothing the model has ever seen

  // tf-idf, scaled to unit length
  const x = [...counts].map(([i, n]) => [i, n * model.idf[i]]);
  const norm = Math.hypot(...x.map(([, v]) => v));
  x.forEach((pair) => (pair[1] /= norm));

  const z = model.weights.map((row, c) => x.reduce((sum, [i, v]) => sum + row[i] * v, model.intercept[c]));
  const top = Math.max(...z);
  const exp = z.map((v) => Math.exp(v - top));
  const total = exp.reduce((a, b) => a + b, 0);
  const probs = exp.map((v) => v / total);
  const best = probs.indexOf(Math.max(...probs));

  // how far each word pushed towards the winner, compared with the average class
  const words = x
    .map(([i, v]) => ({
      word: model.words[i],
      push: v * (model.weights[best][i] - model.weights.reduce((s, row) => s + row[i], 0) / model.weights.length),
    }))
    .filter((w) => w.push > 0)
    .sort((a, b) => b.push - a.push);

  return { probs, best, label: model.labels[best], known: counts.size, words };
}

const COLOURS = ["var(--cyan)", "var(--lime)", "var(--violet)", "var(--pink)"];
const SAMPLES = [
  "United Nations calls for ceasefire as peace talks resume",
  "Late goal sends the home team into the championship final",
  "Oil prices climb and shares fall as investors fear inflation",
  "Scientists unveil a faster computer chip for artificial intelligence",
];

export function initDemo({ onResult = () => {} } = {}) {
  const $ = (id) => document.getElementById(id);
  const card = $("demo"), input = $("demoInput"), meta = $("demoMeta");
  const verdict = $("demoVerdict"), bars = $("demoBars"), words = $("demoWords");
  let lastLabel = null;

  const ready = () =>
    loadModel().then((m) => {
      meta.textContent = `${(m.accuracy * 100).toFixed(1)}% accurate on ${m.testSize.toLocaleString("en-US")} unseen articles`;
      if (!bars.children.length) {
        bars.innerHTML = m.labels
          .map((label, i) => `<li style="--c:${COLOURS[i]}"><span>${label}</span><div><i></i></div><em>–</em></li>`)
          .join("");
      }
      return m;
    });

  async function run() {
    let model;
    try { model = await ready(); }
    catch { verdict.textContent = "The model didn't load. Check your connection and type again."; return; }

    const text = input.value.trim();
    const result = text ? classify(model, text) : null;
    [...bars.children].forEach((li, i) => {
      li.classList.toggle("win", result?.best === i);
      li.querySelector("i").style.width = result ? `${result.probs[i] * 100}%` : "0";
      li.querySelector("em").textContent = result ? `${(result.probs[i] * 100).toFixed(1)}%` : "–";
    });

    if (!result) {
      verdict.textContent = text ? "I don't know any of those words yet." : "Waiting for a headline…";
      words.innerHTML = "";
      lastLabel = null;
      return;
    }
    const p = result.probs[result.best];
    const caution = result.known < 3 ? "very few known words" : p < 0.6 ? "not very sure" : "";
    verdict.innerHTML = `<b style="color:${COLOURS[result.best]}">${result.label}</b>${caution ? ` <span>(${caution})</span>` : ""}`;
    const max = result.words[0]?.push ?? 1;
    // vocabulary words are letters and digits only, so they are safe to place in markup
    words.innerHTML = result.words
      .slice(0, 5)
      .map((w) => `<li style="--c:${COLOURS[result.best]}"><span>${w.word}</span><div><i style="width:${(w.push / max) * 100}%"></i></div></li>`)
      .join("");
    if (result.label !== lastLabel) onResult(result);
    lastLabel = result.label;
  }

  $("demoSamples").innerHTML = SAMPLES.map((s) => `<button type="button" class="demo__sample">${s}</button>`).join("");
  $("demoSamples").addEventListener("click", (e) => {
    const b = e.target.closest(".demo__sample");
    if (!b) return;
    input.value = b.textContent;
    run();
  });
  input.addEventListener("input", run);

  // fetch the model shortly before the card scrolls into view
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    run();
  }, { rootMargin: "600px 0px" }).observe(card);
}
