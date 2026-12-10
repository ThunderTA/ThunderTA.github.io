// A single particle cloud that morphs between "data" shapes as you scroll.
import * as THREE from "three";

const PALETTE = {
  cyan: new THREE.Color("#5cf2ff"),
  violet: new THREE.Color("#b46cff"),
  lime: new THREE.Color("#c6ff4a"),
  pink: new THREE.Color("#ff7ac6"),
  orange: new THREE.Color("#ffb35c"),
  white: new THREE.Color("#eef1fb"),
};
// Night: glowing light on black. Day: ink dots on paper, like a scatter plot.
const THEMES = {
  night: { cyan: "#5cf2ff", violet: "#b46cff", lime: "#c6ff4a", pink: "#ff7ac6", orange: "#ffb35c", white: "#eef1fb" },
  day: { cyan: "#0891b2", violet: "#7c3aed", lime: "#5b980d", pink: "#db2777", orange: "#d97706", white: "#2b3361" },
};
// same order as the ACCENTS used for the skill-pipeline stages in main.js
const CLUSTER_COLORS = [PALETTE.cyan, PALETTE.violet, PALETTE.lime, PALETTE.pink, PALETTE.orange];

export const SHAPE_LABELS = {
  sphere: "embedding_sphere",
  wave: "loss_landscape",
  clusters: "k_means(k=5)",
  network: "neural_net.forward()",
  helix: "commit_helix",
  text: "hello_world",
};

export function createScene(canvas, { reduced = false, theme = "night" } = {}) {
  const isMobile = window.matchMedia("(max-width: 760px)").matches;
  const N = isMobile ? 2200 : 4200;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 7.5);

  const group = new THREE.Group();
  scene.add(group);

  // ── particle buffers ─────────────────────────────
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const size = new Float32Array(N);
  const speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    size[i] = 0.35 + Math.random() ** 3 * 1.4;
    speed[i] = 0.025 + Math.random() * 0.04;
    // start collapsed at center so the first morph is a "big bang"
    pos[i * 3] = (Math.random() - 0.5) * 0.1;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 0.1;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixel: { value: renderer.getPixelRatio() },
    uSize: { value: isMobile ? 40 : 52 },
    uMouse: { value: new THREE.Vector2(9, 9) },
    uAspect: { value: 1 },
    uOpacity: { value: 1 },
    uWobble: { value: reduced ? 0 : 1 },
    uHot: { value: new THREE.Vector3(1, 1, 1) }, // colour particles flare to near the cursor
    uCrisp: { value: 0 }, // 0 = soft glow, 1 = hard dot
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 color;
      attribute float aSize;
      uniform float uTime, uPixel, uSize, uAspect, uWobble;
      uniform vec2 uMouse;
      uniform vec3 uHot;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float s = aSize * 10.0;
        p += uWobble * 0.035 * vec3(
          sin(uTime * 0.9 + position.y * 2.7 + s),
          cos(uTime * 0.7 + position.x * 2.3 + s),
          sin(uTime * 0.8 + position.z * 2.9 + s));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;

        // cursor repulsion in screen space
        vec2 ndc = gl_Position.xy / gl_Position.w;
        vec2 d = ndc - uMouse;
        d.x *= uAspect;
        float f = smoothstep(0.32, 0.0, length(d));
        vec2 push = normalize(d + 1e-5) * f * 0.14;
        push.x /= uAspect;
        gl_Position.xy += push * gl_Position.w;

        gl_PointSize = uSize * aSize * uPixel / -mv.z;
        vColor = mix(color, uHot, f * 0.6);
        vAlpha = 0.45 + 0.55 * clamp(aSize, 0.0, 1.0) + f * 0.4;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity, uCrisp;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.0, d);
        float a = mix(soft * soft, smoothstep(0.5, 0.32, d), uCrisp);
        gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);
      }`,
  });

  const points = new THREE.Points(geo, mat);
  group.add(points);

  // ── network edges (lines), shown only for the network shape ──
  const LAYERS = [5, 9, 13, 9, 4];
  const nodes = [];
  LAYERS.forEach((count, li) => {
    const x = (li - (LAYERS.length - 1) / 2) * 1.35;
    for (let j = 0; j < count; j++) {
      const a = (j / count) * Math.PI * 2;
      const r = 0.25 + count * 0.11;
      nodes.push({ layer: li, v: new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r) });
    }
  });
  const edges = [];
  for (let a = 0; a < nodes.length; a++)
    for (let b = 0; b < nodes.length; b++)
      if (nodes[b].layer === nodes[a].layer + 1 && Math.random() < 0.55) edges.push([a, b]);
  const linePos = new Float32Array(edges.length * 6);
  edges.forEach(([a, b], i) => {
    nodes[a].v.toArray(linePos, i * 6);
    nodes[b].v.toArray(linePos, i * 6 + 3);
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x7f8cff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  group.add(lines);

  // ── day / night ──
  let isDay = false;
  const PAPER = new THREE.Color().setStyle("#f4f5fb", THREE.LinearSRGBColorSpace);
  // "dimmer" means darker on a black page but paler on a white one
  const dim = (c, f) => (isDay ? c.lerp(PAPER, 1 - f) : c.multiplyScalar(f));

  function applyPalette(name) {
    isDay = name === "day";
    // the particle shader writes colours straight to screen, so day colours skip colour management
    for (const [key, hex] of Object.entries(THEMES[isDay ? "day" : "night"])) {
      if (isDay) PALETTE[key].setStyle(hex, THREE.LinearSRGBColorSpace);
      else PALETTE[key].set(hex);
    }
    uniforms.uHot.value.setScalar(isDay ? 0.1 : 1);
    uniforms.uCrisp.value = isDay ? 1 : 0;
    uniforms.uSize.value = (isMobile ? 40 : 52) * (isDay ? 0.6 : 1);
    mat.blending = lineMat.blending = isDay ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.needsUpdate = lineMat.needsUpdate = true;
    lineMat.color.set(isDay ? "#4f5bd5" : "#7f8cff");
  }
  applyPalette(theme);

  // ── shape generators: fill target position + color arrays ──
  const tgtPos = new Float32Array(N * 3);
  const tgtCol = new Float32Array(N * 3);
  const tmp = new THREE.Color();
  const rand = () => Math.random() * 2 - 1;
  const gauss = () => {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const setP = (i, x, y, z) => { tgtPos[i * 3] = x; tgtPos[i * 3 + 1] = y; tgtPos[i * 3 + 2] = z; };
  const setC = (i, c) => { tgtCol[i * 3] = c.r; tgtCol[i * 3 + 1] = c.g; tgtCol[i * 3 + 2] = c.b; };

  // per-particle random seeds reused by animated shapes
  const seedA = new Float32Array(N).map(() => Math.random());
  const seedB = new Float32Array(N).map(() => Math.random());

  const shapes = {
    sphere() {
      const R = 2.3;
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) {
        let x, y, z;
        if (i < N * 0.78) {
          const t = i / (N * 0.78);
          y = 1 - t * 2;
          const r = Math.sqrt(1 - y * y);
          const th = golden * i;
          const jitter = 1 + gauss() * 0.025;
          x = Math.cos(th) * r * R * jitter; z = Math.sin(th) * r * R * jitter; y *= R * jitter;
        } else {
          // orbiting ring of "outliers"
          const a = seedA[i] * Math.PI * 2;
          const rr = R * (1.35 + seedB[i] * 0.45);
          x = Math.cos(a) * rr; y = gauss() * 0.06; z = Math.sin(a) * rr;
          const tilt = 0.45;
          const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
          z = y * Math.sin(tilt) + z * Math.cos(tilt); y = y2;
        }
        setP(i, x, y, z);
        const t = (y / R + 1) / 2;
        tmp.copy(PALETTE.violet).lerp(PALETTE.cyan, t);
        if (seedA[i] > 0.97) tmp.copy(PALETTE.lime);
        setC(i, tmp);
      }
    },
    wave(time = 0) {
      const side = Math.ceil(Math.sqrt(N));
      for (let i = 0; i < N; i++) {
        const gx = (i % side) / side - 0.5;
        const gz = Math.floor(i / side) / side - 0.5;
        const x = gx * 9, z = gz * 6;
        const y =
          Math.sin(x * 0.9 + time * 0.8) * 0.35 +
          Math.cos(z * 1.3 + time * 0.6) * 0.3 -
          Math.exp(-((x - 1.2) ** 2 + (z + 0.4) ** 2) / 1.6) * 1.1; // the global minimum
        setP(i, x, y - 0.6, z);
        const t = THREE.MathUtils.clamp((y + 1.3) / 2, 0, 1);
        tmp.copy(PALETTE.lime).lerp(PALETTE.cyan, t).lerp(PALETTE.violet, Math.max(0, t - 0.6));
        setC(i, tmp);
      }
    },
    clusters(focus = -1) {
      // one cluster per pipeline stage, laid out left → right like the cards
      const centers = [
        [-2.9, 0.8, 0.1], [-1.45, -0.9, 0.8], [0, 0.9, -0.5], [1.45, -0.8, 0.6], [2.9, 0.7, 0],
      ];
      for (let i = 0; i < N; i++) {
        const k = i % centers.length;
        const c = centers[k];
        const spread = k === focus ? 0.75 : focus >= 0 ? 0.42 : 0.55;
        setP(i, c[0] + gauss() * spread * 0.5 + rand() * 0.05, c[1] + gauss() * spread * 0.5, c[2] + gauss() * spread * 0.5);
        tmp.copy(CLUSTER_COLORS[k]);
        if (focus >= 0 && k !== focus) dim(tmp, 0.25);
        setC(i, tmp);
      }
    },
    network(time = 0) {
      const NODE_PTS = Math.floor(N * 0.35);
      for (let i = 0; i < N; i++) {
        if (i < NODE_PTS) {
          const n = nodes[i % nodes.length].v;
          setP(i, n.x + gauss() * 0.06, n.y + gauss() * 0.06, n.z + gauss() * 0.06);
          tmp.copy(PALETTE.white).lerp(PALETTE.cyan, 0.4);
        } else {
          // signals travelling along edges
          const [a, b] = edges[i % edges.length];
          const t = (seedA[i] + time * (0.12 + seedB[i] * 0.2)) % 1;
          const A = nodes[a].v, B = nodes[b].v;
          setP(i, A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t);
          tmp.copy(PALETTE.violet).lerp(PALETTE.pink, t);
        }
        setC(i, tmp);
      }
    },
    helix(time = 0) {
      const len = 8;
      for (let i = 0; i < N; i++) {
        const u = seedA[i];
        const x = (u - 0.5) * len;
        const a = u * Math.PI * 7 + time * 0.4;
        const kind = i % 5;
        let y, z;
        if (kind < 2) {
          const off = kind === 0 ? 0 : Math.PI;
          y = Math.cos(a + off) * 1.1 + gauss() * 0.05;
          z = Math.sin(a + off) * 1.1 + gauss() * 0.05;
          tmp.copy(kind === 0 ? PALETTE.cyan : PALETTE.violet);
        } else if (kind < 4) {
          // rungs
          const step = Math.round(u * 46) / 46;
          const ar = step * Math.PI * 7 + time * 0.4;
          const xr = (step - 0.5) * len;
          const t = seedB[i] * 2 - 1;
          y = Math.cos(ar) * 1.1 * t;
          z = Math.sin(ar) * 1.1 * t;
          setP(i, xr, y, z);
          dim(tmp.copy(PALETTE.lime), 0.7);
          setC(i, tmp);
          continue;
        } else {
          y = gauss() * 1.4; z = gauss() * 1.4;
          dim(tmp.copy(PALETTE.white), 0.35);
        }
        setP(i, x, y, z);
        setC(i, tmp);
      }
    },
    text: (() => {
      let cache = null;
      return function () {
        if (!cache) {
          const cw = 600, ch = 300;
          const cv = document.createElement("canvas");
          cv.width = cw; cv.height = ch;
          const cx = cv.getContext("2d");
          cx.fillStyle = "#fff";
          cx.font = "700 250px 'Space Grotesk', system-ui, sans-serif";
          cx.textAlign = "center"; cx.textBaseline = "middle";
          cx.fillText("AU", cw / 2, ch / 2 + 10);
          const data = cx.getImageData(0, 0, cw, ch).data;
          const pts = [];
          for (let y = 0; y < ch; y += 2)
            for (let x = 0; x < cw; x += 2)
              if (data[(y * cw + x) * 4 + 3] > 128) pts.push([(x / cw - 0.5) * 6, -(y / ch - 0.5) * 3]);
          cache = pts;
        }
        for (let i = 0; i < N; i++) {
          const p = cache[Math.floor(seedA[i] * cache.length)] || [0, 0];
          const z = gauss() * 0.12;
          setP(i, p[0] + gauss() * 0.02, p[1] + gauss() * 0.02, z);
          tmp.copy(PALETTE.cyan).lerp(PALETTE.violet, (p[0] + 3) / 6).lerp(PALETTE.pink, Math.max(0, (p[0] - 1) / 4));
          setC(i, tmp);
        }
      };
    })(),
  };

  // per-shape layout (offset/opacity/scale), desktop vs mobile
  const LAYOUT = {
    sphere: { x: 2.4, y: 0, s: 1, o: 1, mx: 0, my: 0.15, mo: 0.75 },
    wave: { x: 0, y: -0.6, s: 1, o: 0.32, mx: 0, my: -1, mo: 0.25 },
    clusters: { x: 0, y: 0, s: 1.1, o: 0.55, mx: 0, my: 0, mo: 0.35 },
    network: { x: 0, y: 0, s: 1.15, o: 0.42, mx: 0, my: 0, mo: 0.3 },
    helix: { x: 0, y: 0, s: 1, o: 0.45, mx: 0, my: 0, mo: 0.3 },
    text: { x: 3.0, y: -1.5, s: 0.72, o: 0.95, mx: 0, my: -2.2, mo: 0.5 },
  };

  let current = "sphere";
  let focus = -1;
  const animated = { wave: true, network: true, helix: true };
  shapes.sphere();

  const state = { x: 0, y: 0, s: 1, o: 0, lineO: 0, rotY: 0, rotX: 0, spin: 0 };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let scrollBoost = 0;

  function setShape(name) {
    if (!shapes[name] || name === current) return;
    current = name;
    // keep accumulated spin within one turn so flat shapes don't unwind several rotations
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    state.spin = wrap(state.spin);
    state.rotY = wrap(state.rotY);
    if (name === "clusters") shapes.clusters(focus);
    else shapes[name](clock.elapsedTime);
    // re-randomise per-particle speed a little each morph for an organic stagger
    for (let i = 0; i < N; i++) speed[i] = 0.02 + Math.random() * 0.045;
  }

  function setTheme(name) {
    applyPalette(name);
    if (current === "clusters") shapes.clusters(focus);
    else shapes[current](clock.elapsedTime);
    col.set(tgtCol); // recolour at once, no muddy in-between frames
  }

  function focusCluster(k) {
    focus = k;
    if (current === "clusters") shapes.clusters(focus);
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uAspect.value = w / h;
  }
  window.addEventListener("resize", resize);
  resize();

  window.addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    uniforms.uMouse.value.set(mouse.tx, mouse.ty);
  });
  document.addEventListener("pointerleave", () => uniforms.uMouse.value.set(9, 9));

  const clock = new THREE.Clock();
  let frame = 0;

  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    uniforms.uTime.value = t;

    if (animated[current] && !reduced && frame % 2 === 0) shapes[current](t);

    // morph current → target
    const k = 1;
    for (let i = 0; i < N; i++) {
      const sp = reduced ? 1 : speed[i] * (dt * 60);
      const i3 = i * 3;
      pos[i3] += (tgtPos[i3] - pos[i3]) * sp * k;
      pos[i3 + 1] += (tgtPos[i3 + 1] - pos[i3 + 1]) * sp * k;
      pos[i3 + 2] += (tgtPos[i3 + 2] - pos[i3 + 2]) * sp * k;
      col[i3] += (tgtCol[i3] - col[i3]) * 0.06;
      col[i3 + 1] += (tgtCol[i3 + 1] - col[i3 + 1]) * 0.06;
      col[i3 + 2] += (tgtCol[i3 + 2] - col[i3 + 2]) * 0.06;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    // layout easing
    const mobile = window.innerWidth <= 760;
    const L = LAYOUT[current];
    const ease = 0.045;
    state.x += ((mobile ? L.mx : L.x) - state.x) * ease;
    state.y += ((mobile ? L.my : L.y) - state.y) * ease;
    state.s += (L.s * (mobile ? 0.72 : 1) - state.s) * ease;
    state.o += ((mobile ? L.mo : L.o) - state.o) * 0.03;
    state.lineO += ((current === "network" ? 0.22 : 0) - state.lineO) * 0.05;
    group.position.set(state.x, state.y, 0);
    group.scale.setScalar(state.s);
    // ink dots compete with text more than glows do, most of all on a narrow screen
    uniforms.uOpacity.value = state.o * (isDay && mobile ? 0.5 : 1);
    lineMat.opacity = state.lineO * (mobile ? 0.6 : 1);

    // rotation: idle spin + cursor parallax + scroll velocity
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    scrollBoost *= 0.92;
    if (!reduced) state.spin += dt * (current === "text" || current === "wave" ? 0.0 : 0.12) + scrollBoost * 0.002;
    const flat = current === "text" || current === "wave";
    const targetRotY = (flat ? 0 : state.spin) + mouse.x * (flat ? 0.35 : 0.5);
    const targetRotX = -mouse.y * 0.3 + (current === "wave" ? 0.35 : 0);
    state.rotY += (targetRotY - state.rotY) * 0.06;
    state.rotX += (targetRotX - state.rotX) * 0.06;
    group.rotation.set(state.rotX, state.rotY, current === "helix" ? 0.25 : 0);

    renderer.render(scene, camera);
    frame++;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return {
    setTheme,
    setShape,
    focusCluster,
    nudge(v) { scrollBoost += v; },
    get shape() { return current; },
  };
}
