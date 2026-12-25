// Draws the portrait with its night colour and the storm light around the edges.
// light: 'dawn' gives the warm version. Used by the live version (portrait-worker.js) and by tools/art.mjs for the still picture.
const BOX = { x: -345, y: -300, w: 690, h: 640 };

function portrait(c, W, H, st, half) {
  const s = W / BOX.w, p = st.power || 0;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.clearRect(0, 0, W, H);
  c.setTransform(s, 0, 0, s, -BOX.x * s, -BOX.y * s);
  K = s;
  hero(c, st);

  // night colour, lighter at the face
  c.globalCompositeOperation = 'source-atop';
  const g = c.createRadialGradient(-15, 20, 70, -15, 40, 430);
  const a = 1 - .45 * p;
  const warm = st.light === 'dawn';
  g.addColorStop(0, 'rgba(24,34,104,0)');
  g.addColorStop(.3, warm ? 'rgba(120,50,90,.06)' : `rgba(24,34,104,${.1 * a})`);
  g.addColorStop(1, warm ? 'rgba(70,34,96,.42)' : `rgba(12,18,66,${.62 * a})`);
  c.fillStyle = g;
  c.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);

  // storm light along the edges, drawn at half size so it is soft and cheap
  const h = half.getContext('2d'), w2 = half.width, h2 = half.height;
  const rim = (dx, dy, colour, alpha) => {
    h.globalCompositeOperation = 'source-over';
    h.clearRect(0, 0, w2, h2);
    h.drawImage(c.canvas, 0, 0, w2, h2);
    h.globalCompositeOperation = 'destination-out';
    h.drawImage(c.canvas, dx * s / 2, dy * s / 2, w2, h2);
    h.globalCompositeOperation = 'source-in';
    h.fillStyle = colour;
    h.fillRect(0, 0, w2, h2);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, alpha);
    c.drawImage(half, 0, 0, W, H);
    c.globalAlpha = 1;
  };
  if (warm) {
    rim(-4, 3, '#8d4f86', .4);
    rim(5, 3.4, '#ff9a5c', .7);
    rim(1.8, 1.2, '#ffe9c4', .8);
  } else {
    rim(-5, 3.5, '#4fa6ee', .42 + .5 * p);
    rim(-1.8, 1.2, '#d3f4ff', .6 + .4 * p);
    rim(3.5, 2.6, '#5b8fe0', .4 + .5 * p);
  }

  if (p > 0) glow(c, s, st, p);
  c.globalCompositeOperation = 'source-over';
}

function glow(c, s, st, p) {
  c.setTransform(s, 0, 0, s, -BOX.x * s, -BOX.y * s);
  c.globalCompositeOperation = 'lighter';
  const open = 1 - clamp(st.blink || 0), at = headWarp(st, 95);
  for (const side of [-1, 1]) {
    const [x, y] = at([side * 51.5 + st.look[0], st.look[1] - 1]);
    for (const [r, a, rgb] of [[15, .55, '190,245,255'], [44, .42, '70,170,255'], [105, .24, '40,110,255']]) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${a * p * open})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
}
