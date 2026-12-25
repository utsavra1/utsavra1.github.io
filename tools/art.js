// Pictures for the site, drawn once and saved by art.mjs.
const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

function still(W, st = {}) {
  const H = Math.round(W * BOX.h / BOX.w), c = make(W, H);
  portrait(c.getContext('2d'), W, H, { t: 1, power: 0, blink: 0, look: [-3, 1], yaw: -.1, pitch: .03, tilt: -.03, wind: 0, lift: 0, ...st }, make(W >> 1, H >> 1));
  return c;
}

// one bank of storm clouds that repeats without a seam. cols: shade, body, light, bright edge
function clouds(W, H, seed, heaps, y0, spread, size, cols) {
  const c = make(W, H), x = c.getContext('2d'), r = rng(seed), A = [];
  for (let i = 0; i < heaps; i++) A.push([(i + .5 + (r() - .5) * .6) / heaps * W, y0 + r() * spread, size * (.7 + .6 * r())]);
  const floor = y0 + spread + size * .55, f = x.createLinearGradient(0, y0 + spread * .6, 0, floor);
  f.addColorStop(0, rgba(cols[0], 0)); f.addColorStop(1, cols[0]); x.fillStyle = f; x.fillRect(0, 0, W, H);
  A.sort((a, b) => a[1] - b[1]);
  for (const [hx, hy, R] of A) {
    const C = [], wide = R * (1.7 + .7 * r()), lean = (r() - .5) * .5;
    // towers: a few big domes that overlap, each edged with smaller puffs
    const domes = [[0, .62, .62]]; for (let i = 0; i < 5; i++) { const u = (i / 4 - .5) * 1.7 + (r() - .5) * .2; domes.push([u, .1 + .38 * (1 - Math.abs(u)) + .1 * r(), .34 + .2 * (1 - Math.abs(u)) * r()]); }
    for (const [u, up, q] of domes) {
      const cx = u * wide * .8 + lean * up * R, cy = hy - up * R, cr0 = q * R; C.push([cx, cy, cr0]);
      const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI * (1.08 + .84 * (i + (r() - .5) * .5) / (n - 1)) , k = cr0 * (.24 + .2 * r()); C.push([cx + Math.cos(a) * cr0 * .9, cy + Math.sin(a) * cr0 * .86, k]); }
    }
    for (const off of [-W, 0, W]) {
      const X = hx + off; if (X + wide * 1.8 < 0 || X - wide * 1.8 > W) continue;
      const T = make(W, H), t = T.getContext('2d');
      const lay = (col, dx, dy, k, op) => { t.globalCompositeOperation = op; t.fillStyle = col; t.beginPath(); for (const [a, b, q] of C) { const m = q * k; t.moveTo(X + a + dx + m, b + dy); t.arc(X + a + dx, b + dy, m, 0, 7); } t.ellipse(X + dx, hy + dy + R * .3, wide * 1.05, R * .5, 0, 0, 7); t.fill(); };
      lay(cols[3], 0, 0, 1, 'source-over'); lay(cols[2], R * .012, R * .028, .985, 'source-atop'); lay(cols[1], R * .05, R * .13, .95, 'source-atop'); lay(cols[0], R * .1, R * .34, .92, 'source-atop');
      t.globalCompositeOperation = 'source-atop';
      let g = t.createLinearGradient(0, hy - R * .9, 0, hy + R * .35); g.addColorStop(0, rgba(cols[0], 0)); g.addColorStop(1, cols[0]); t.fillStyle = g; t.fillRect(0, 0, W, H);
      t.globalCompositeOperation = 'destination-out'; // the underside melts into the bank below
      g = t.createLinearGradient(0, hy + R * .3, 0, hy + R * .8); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); t.fillStyle = g; t.fillRect(0, 0, W, H);
      x.drawImage(T, 0, 0);
    }
  }
  return c;
}

// sunrise over the Himalaya with a stupa on the near hill
function dawn(W, H) {
  const c = make(W, H), x = c.getContext('2d');
  const jag = (a, b, rough, r, n) => { let P = [a, b]; for (let i = 0; i < n; i++) { const Q = [P[0]]; for (let j = 1; j < P.length; j++) { const u = P[j - 1], v = P[j], d = (v[0] - u[0]); Q.push([(u[0] + v[0]) / 2 + (r() - .5) * d * .18, (u[1] + v[1]) / 2 + (r() - .5) * Math.abs(d) * rough], v); } P = Q; } return P; };
  const poly = (P, col) => { x.fillStyle = col; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); };
  function range(seed, pts, rough, base, lit, mid, dark, foot, detail) {
    const r = rng(seed); let S = [];
    for (let i = 1; i < pts.length; i++) S = S.concat(jag(pts[i - 1], pts[i], rough, r, 5).slice(i > 1 ? 1 : 0));
    const g = x.createLinearGradient(0, Math.min(...pts.map(p => p[1])), 0, base); g.addColorStop(0, lit); g.addColorStop(.75, mid); g.addColorStop(1, foot);
    const shape = [...S, [W, H], [0, H]];
    poly(shape, g);
    x.save(); x.beginPath(); shape.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.clip();
    // shaded faces: the sun is low on the right, so the left side of every spur is dark
    pts.forEach(([px, py], i) => {
      const L = pts[i - 1], N = pts[i + 1]; if (!L || !N || L[1] < py || N[1] < py) return;
      const h = base - py, spine = [[px, py - 4]]; let sx = px, sy = py;
      while (sy < base) { const st = h * (.06 + .1 * r()); sy += st; sx += st * (r() < .62 ? .55 : -.75) * (.5 + r()); spine.push([sx, sy]); }
      const gd = x.createLinearGradient(0, py, 0, base); gd.addColorStop(0, dark); gd.addColorStop(1, foot);
      const gully = [[L[0], L[1] - 30], [L[0], L[1]]]; let gx = L[0], gy = L[1]; while (gy < base) { const st = h * (.05 + .09 * r()); gy += st; gx += st * (r() < .6 ? -.8 : .7) * (.5 + r()); gully.push([gx, gy]); }
      poly([...spine, ...gully.reverse(), [px - (px - L[0]) * .4, py - 60], [px, py - 60]], gd);
      for (let k = 0; k < detail; k++) { // light on small ridges inside the shade, shade between ridges in the light
        const t = .12 + .7 * r(), left = r() < .35, q = spine[Math.min(spine.length - 1, Math.floor(t * spine.length))], len = h * (.12 + .2 * r()), dir = left ? -1 : 1;
        const a = [q[0] + dir * h * (.05 + .25 * r()), q[1]], b = [a[0] + dir * len * .5, a[1] + len], m = [a[0] + dir * len * .12, a[1] + len * .55];
        x.globalAlpha = left ? .28 : .5; poly([a, b, [b[0] - len * .16, b[1] + len * .1], m], left ? lit : dark); x.globalAlpha = 1;
      }
    });
    x.restore();
  }
  const u = v => v * W, v = q => q * H;
  range(4, [[0, v(.46)], [u(.07), v(.36)], [u(.13), v(.43)], [u(.22), v(.27)], [u(.29), v(.38)], [u(.37), v(.3)], [u(.45), v(.41)], [u(.55), v(.29)], [u(.63), v(.38)], [u(.72), v(.24)], [u(.8), v(.37)], [u(.9), v(.29)], [W, v(.4)]], .22, v(.72), '#ffd3b0', '#e79aa0', '#a06fa0', '#c98aa6', 5);
  range(11, [[0, v(.5)], [u(.05), v(.44)], [u(.11), v(.53)], [u(.2), v(.33)], [u(.235), v(.4)], [u(.33), v(.55)], [u(.42), v(.42)], [u(.5), v(.57)], [u(.6), v(.45)], [u(.68), v(.55)], [u(.8), v(.2)], [u(.823), v(.245)], [u(.845), v(.215)], [u(.93), v(.48)], [W, v(.42)]], .26, v(.84), '#fff0d8', '#f2a590', '#6b4d92', '#8c5f98', 8);
  // mist between the ranges
  const m = x.createLinearGradient(0, v(.6), 0, v(.82)); m.addColorStop(0, 'rgba(255,196,160,0)'); m.addColorStop(1, 'rgba(240,160,150,.75)'); x.fillStyle = m; x.fillRect(0, v(.6), W, H);
  const hill = (seed, y, amp, col, col2) => { const r = rng(seed), a = r() * 6, b = r() * 6, P = []; for (let i = 0; i <= W; i += 6) P.push([i, y - amp * (.55 * Math.sin(i / W * 7 + a) + .3 * Math.sin(i / W * 17 + b)) - amp * .12 * Math.sin(i / 23)]); const g = x.createLinearGradient(0, y - amp, 0, H); g.addColorStop(0, col); g.addColorStop(1, col2); poly([...P, [W, H], [0, H]], g); return i => P[Math.round(i / 6)][1]; };
  hill(3, v(.76), v(.05), '#7a4d86', '#4a3373');
  hill(8, v(.85), v(.05), '#47306e', '#251d52');
  const top = hill(15, v(.94), v(.035), '#1b1743', '#0b0d28');
  // stupa: dome, square tower, stepped spire, prayer flags
  const sx = u(.29), sy = top(sx) + 8, k = v(.0014), col = '#15123a', B = (a, b, w, h) => x.fillRect(sx + a * k, sy + b * k, w * k, h * k);
  x.fillStyle = col; B(-120, -14, 240, 40); B(-98, -28, 196, 16);
  x.beginPath(); x.ellipse(sx, sy - 26 * k, 82 * k, 68 * k, 0, Math.PI, 0); x.fill();
  B(-20, -118, 40, 28); B(-27, -123, 54, 6);
  for (let i = 0; i < 13; i++) { const w = 40 - i * 2.6; B(-w / 2, -130 - i * 5.4, w, 4.6); }
  B(-13, -203, 26, 4); x.beginPath(); x.moveTo(sx - 9 * k, sy - 203 * k); x.lineTo(sx, sy - 232 * k); x.lineTo(sx + 9 * k, sy - 203 * k); x.fill();
  const flags = ['#3f6fd1', '#f3ead9', '#d8283c', '#3d8a5a', '#e7b13c'];
  for (const end of [-250, -165, 170, 262]) { const ex = sx + end * k, ey = top(clamp(ex, 0, W)) - 6 * k, ax = sx, ay = sy - 200 * k, n = 17, q = t => [lerp(ax, ex, t), lerp(ay, ey, t) + Math.sin(t * Math.PI) * 26 * k];
    x.strokeStyle = 'rgba(21,18,58,.9)'; x.lineWidth = 1.2 * k; x.beginPath(); for (let i = 0; i <= 24; i++) { const p = q(i / 24); i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke();
    for (let i = 1; i < n; i++) { const a = q(i / n), b = q((i + .72) / n); x.fillStyle = flags[i % 5]; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(b[0], b[1] + 9 * k); x.lineTo(a[0], a[1] + 9 * k); x.fill(); } }
  return c;
}

const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const grad = (x, H, stops) => { const g = x.createLinearGradient(0, 0, 0, H); stops.forEach(([a, c]) => g.addColorStop(a, c)); return g; };

// portrait in front of the storm; used as the picture of me for search engines and as the icon
function storm(W, H, k, cx, cy, plain) {
  const c = make(W, H), x = c.getContext('2d');
  x.fillStyle = grad(x, H, [[0, '#0b1236'], [.6, '#1d3a78'], [1, '#3a6ea6']]); x.fillRect(0, 0, W, H);
  if (!plain) { const s = H / 900; x.drawImage(clouds(2000, 900, 21, 5, 430, 150, 250, ['#111b3c', '#1a2a55', '#27407a', '#4f78b8']), -300 * s, -60 * s, 2000 * s, H); x.drawImage(clouds(2000, 900, 9, 5, 610, 130, 260, ['#0e1833', '#1a2d5c', '#2f5190', '#7db2e6']), -700 * s, -40 * s, 2000 * s, H); }
  const p = still(Math.round(BOX.w * k), { yaw: -.04, look: [-1, 1] });
  x.drawImage(p, cx + BOX.x * k, cy + BOX.y * k);
  return c;
}
// portrait in the morning light, for the About section
async function morning(W, H) {
  const c = make(W, H), x = c.getContext('2d');
  x.fillStyle = grad(x, H, [[0, '#6a5aa8'], [.35, '#d98a9c'], [.65, '#ffc08e'], [1, '#ffe0b0']]); x.fillRect(0, 0, W, H);
  x.drawImage(dawn(2400, 1000), 900, 0, 1500, 1000, 0, H * .28, W * 1.2, W * .8);
  const k = W / 640; x.drawImage(still(Math.round(BOX.w * k), { light: 'dawn', yaw: .14, look: [3, 0], pitch: 0, tilt: .03, t: 3.2 }), W * .47 + BOX.x * k, H - BOX.h * k + 2);
  return c;
}

const ART = {
  photo: () => storm(1200, 1200, 1.95, 590, 610),
  icon: () => storm(512, 512, 1.52, 250, 262, true),
  about: () => morning(1000, 1120),
  portrait: () => still(1200),
  strike: () => still(1200, { power: 1, frown: 1, lift: .5, t: 2 }),
  cloudsFar: () => clouds(2000, 900, 21, 5, 430, 150, 250, ['#111b3c', '#1a2a55', '#27407a', '#4f78b8']),
  cloudsMid: () => clouds(2000, 900, 9, 5, 610, 130, 260, ['#0e1833', '#1a2d5c', '#2f5190', '#7db2e6']),
  cloudsNear: () => clouds(2000, 500, 17, 6, 300, 80, 190, ['#0a1030', '#121d49', '#223f74', '#5f93cc']),
  dawn: () => dawn(2400, 1000),
};
const draw = async (name, type, q) => (await ART[name]()).toDataURL(type, q);
window.ready = true;
