// Runs the living portrait off the main thread, so scrolling and typing stay smooth.
importScripts('portrait-lib.js', 'portrait-draw.js', 'portrait-scene.js');

let canvas, ctx, half, cssW = 0, dpr = 1, quality = 1, running = false, queued = false;
let time = 0, last = 0, struck = -9, pointerAt = -9, nextBlink = 2.4, blinkAt = -1, said = false, slow = 0, frames = 0;
const want = { x: -.35, y: .1 }, now = { x: -.35, y: .1 };
const next = self.requestAnimationFrame ? (f) => self.requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 33);

function fit() {
  if (!canvas || !cssW) return;
  const w = Math.round(Math.min(1500, cssW * dpr) * quality);
  if (canvas.width === w) return;
  canvas.width = w;
  canvas.height = Math.round(w * BOX.h / BOX.w);
  half = new OffscreenCanvas(w >> 1, canvas.height >> 1);
}

function frame(ms) {
  queued = false;
  if (!running || !canvas) return;
  if (last && ms - last < 30) return loop();
  const dt = last ? (ms - last) / 1000 : .033;
  last = ms;
  // a slow device gets fewer pixels, not fewer frames
  slow = slow * .9 + dt * .1;
  if (++frames > 16 && slow > .062 && quality > .5) { quality *= .8; frames = 0; slow = .033; fit(); }
  time += Math.min(dt, .1);

  if (time - pointerAt > 4) { // nobody is pointing: look around a little
    want.x = -.35 + .5 * Math.sin(time * .37);
    want.y = .05 + .25 * Math.sin(time * .53 + 1);
  }
  const ease = 1 - Math.exp(-dt * 6);
  now.x += (want.x - now.x) * ease;
  now.y += (want.y - now.y) * ease;

  if (time > nextBlink) { blinkAt = time; nextBlink = time + 2.6 + Math.random() * 3.4; }
  const b = (time - blinkAt) / .17, blink = b >= 0 && b <= 1 ? Math.sin(b * Math.PI) : 0;
  const s = time - struck, power = s < 0 ? 0 : s < .07 ? s / .07 : s < .8 ? 1 : Math.max(0, 1 - (s - .8) / 1.4);

  portrait(ctx, canvas.width, canvas.height, {
    t: time, power, blink, frown: power,
    look: [now.x * 7, now.y * 4.5], yaw: now.x * .24, pitch: now.y * .13, tilt: -now.x * .035,
    wind: .12 * Math.sin(time * .8) + power * .4, lift: power * .5,
  }, half);
  if (!said) { said = true; postMessage('drawn'); }
  loop();
}
function loop() { if (running && !queued) { queued = true; next(frame); } }

onmessage = ({ data }) => {
  if (data.canvas) { canvas = data.canvas; ctx = canvas.getContext('2d'); }
  if (data.width) { cssW = data.width; dpr = data.dpr; fit(); }
  if (data.look) { want.x = data.look[0]; want.y = data.look[1]; pointerAt = time; }
  if (data.strike) struck = time;
  if ('run' in data) { running = data.run; last = 0; loop(); }
};
