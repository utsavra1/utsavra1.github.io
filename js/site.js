const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = (id) => document.getElementById(id);

/* ---------- storm ---------- */
{
  const stage = byId('top'), me = byId('me'), rain = byId('rain'), sky = byId('bolts'), flash = byId('flash'), button = byId('strike');
  let live = null, seen = true;

  // living portrait: drawn in a worker, with the still picture as the fallback
  if (!calm && window.OffscreenCanvas && HTMLCanvasElement.prototype.transferControlToOffscreen) {
    try {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      const worker = new Worker('js/portrait-worker.js');
      worker.onmessage = () => me.classList.add('live');
      worker.onerror = () => { live = null; me.classList.remove('live'); canvas.remove(); };
      me.append(canvas);
      const off = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: off, width: me.clientWidth, dpr: Math.min(devicePixelRatio, 2) }, [off]);
      live = worker;
      new ResizeObserver(() => live?.postMessage({ width: me.clientWidth, dpr: Math.min(devicePixelRatio, 2) })).observe(me);
    } catch { live = null; }
  }

  if (!calm) {
    const r2 = rain.getContext('2d'), s2 = sky.getContext('2d');
    let W = 0, H = 0, drops = [], bolts = [], lastStrike = -9e9, distant = 0, going = false, before = 0;
    const size = () => {
      W = stage.clientWidth; H = stage.clientHeight;
      rain.width = W; rain.height = H;
      const d = Math.min(devicePixelRatio, 2);
      sky.width = W * d; sky.height = H * d; s2.setTransform(d, 0, 0, d, 0, 0);
      drops = Array.from({ length: Math.min(110, Math.round(W / 11)) }, () => ({ x: Math.random() * (W + H * .2), y: Math.random() * H, v: 900 + Math.random() * 900, l: 26 + Math.random() * 46, a: .1 + Math.random() * .22 }));
    };
    size();
    new ResizeObserver(size).observe(stage);

    const jag = (a, b, rough, n) => {
      let p = [a, b];
      for (let i = 0; i < n; i++) {
        const q = [p[0]];
        for (let j = 1; j < p.length; j++) {
          const u = p[j - 1], v = p[j], d = (Math.random() - .5) * rough;
          q.push([(u[0] + v[0]) / 2 - (v[1] - u[1]) * d, (u[1] + v[1]) / 2 + (v[0] - u[0]) * d], v);
        }
        p = q;
      }
      return p;
    };
    const bolt = (x, y, width) => {
      const main = jag([x + (Math.random() - .5) * W * .3, -20], [x, y], .5, 6), all = [[main, width]];
      for (let i = 0; i < 5; i++) {
        const from = main[Math.floor(main.length * (.15 + Math.random() * .6))], len = H * (.1 + Math.random() * .2), a = Math.PI / 2 + (Math.random() - .5) * 2;
        all.push([jag(from, [from[0] + Math.cos(a) * len, from[1] + Math.sin(a) * len], .6, 4), width * .4]);
      }
      return { all, born: performance.now() };
    };
    const strike = (x, y, near) => {
      const t = performance.now();
      if (t - lastStrike < 900) return; // never more than about one flash a second
      lastStrike = t; distant = t + 9000 + Math.random() * 6000;
      bolts.push(bolt(x, y, near ? 3.4 : 1.8));
      flash.style.setProperty('--x', x + 'px');
      flash.style.setProperty('--y', y * .5 + 'px');
      flash.getAnimations().forEach((a) => a.cancel());
      flash.animate([{ opacity: 0 }, { opacity: near ? .8 : .35, offset: .08 }, { opacity: near ? .3 : .12, offset: .3 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
      if (near) live?.postMessage({ strike: true });
    };
    const besideMe = () => { const b = me.getBoundingClientRect(); return [b.left + b.width * (Math.random() < .5 ? .16 : .8), H * .5]; };

    const tick = (t) => {
      if (!going) return;
      const dt = Math.min(.05, (t - before) / 1000); before = t;
      r2.clearRect(0, 0, W, H); r2.strokeStyle = '#cfe9ff'; r2.lineWidth = 1.3; r2.lineCap = 'round';
      for (const d of drops) {
        d.y += d.v * dt; d.x += d.v * dt * -.16;
        if (d.y > H) { d.y = -d.l; d.x = Math.random() * (W + H * .2); }
        r2.globalAlpha = d.a; r2.beginPath(); r2.moveTo(d.x, d.y); r2.lineTo(d.x - d.l * .16, d.y + d.l); r2.stroke();
      }
      if (bolts.length) {
        s2.clearRect(0, 0, W, H);
        bolts = bolts.filter((b) => t - b.born < 520);
        s2.lineJoin = s2.lineCap = 'round';
        for (const b of bolts) {
          const fade = 1 - (t - b.born) / 520;
          for (const [k, colour, a] of [[7, '#3f8fe8', .16], [3.2, '#7cc8ff', .4], [1, '#f4fdff', 1]]) {
            s2.strokeStyle = colour; s2.globalAlpha = a * fade;
            for (const [p, w] of b.all) { s2.lineWidth = w * k; s2.beginPath(); p.forEach((q, i) => i ? s2.lineTo(q[0], q[1]) : s2.moveTo(q[0], q[1])); s2.stroke(); }
          }
        }
        s2.globalAlpha = 1;
      }
      if (t > distant) strike(Math.random() * W, H * (.35 + Math.random() * .2), false);
      requestAnimationFrame(tick);
    };
    const run = () => {
      const on = seen && !document.hidden;
      live?.postMessage({ run: on });
      if (on && !going) { going = true; before = performance.now(); distant = before + 9000; requestAnimationFrame(tick); }
      if (!on) going = false;
    };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(stage);
    document.addEventListener('visibilitychange', run);
    run();

    // eyes and head follow the pointer
    addEventListener('pointermove', (e) => {
      if (!seen || !live) return;
      const b = me.getBoundingClientRect(), k = (v) => Math.max(-1, Math.min(1, v));
      live.postMessage({ look: [k((e.clientX - (b.left + b.width * .48)) / (innerWidth * .45)), k((e.clientY - (b.top + b.height * .47)) / (innerHeight * .5))] });
    }, { passive: true });
    stage.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      const b = stage.getBoundingClientRect();
      strike(e.clientX - b.left, Math.max(120, e.clientY - b.top), true);
    });
    button.hidden = false;
    button.addEventListener('click', () => strike(...besideMe(), true));
    setTimeout(() => strike(...besideMe(), true), 650); // opening moment
  }
}

/* ---------- race the ghost ---------- */
{
  const texts = [
    'every run you finish is saved as a ghost for a friend to race',
    'the server works out your score so nobody can send a fake one',
    'type this line faster than the ghost and the flag is yours',
  ];
  const race = byId('race'), box = byId('line'), input = byId('type'), say = byId('say'), again = byId('again');
  const you = byId('you'), ghost = byId('ghost');
  let n = 0, text = '', letters = [], start = 0, raf = 0, ghostHome = false, finished = false;
  const pace = () => +race.querySelector('[name=pace]:checked').value;
  const ghostTime = () => text.length / 5 / pace() * 60000;
  const place = (el, p) => el.style.setProperty('--p', p);

  function reset(focus) {
    cancelAnimationFrame(raf);
    text = texts[n % texts.length]; start = 0; ghostHome = finished = false;
    box.replaceChildren(...text.split(' ').flatMap((word, i, all) => {
      const w = document.createElement('span'); w.className = 'word';
      for (const c of word + (i < all.length - 1 ? ' ' : '')) w.append(Object.assign(document.createElement('i'), { textContent: c }));
      return [w];
    }));
    letters = [...box.querySelectorAll('i')];
    input.value = ''; input.disabled = false; input.setAttribute('aria-label', 'Type this line: ' + text);
    place(you, 0); place(ghost, 0);
    race.classList.remove('running');
    again.textContent = 'New line';
    say.textContent = 'Start typing. The ghost leaves on your first letter.';
    paint();
    if (focus) input.focus({ preventScroll: true });
  }
  function paint() {
    const v = input.value.toLowerCase(); let right = 0;
    while (right < v.length && v[right] === text[right]) right++;
    letters.forEach((el, i) => { el.className = i < right ? 'ok' : i < v.length ? 'bad' : i === v.length ? 'next' : ''; });
    if (v.length > right) say.textContent = 'Oops, a wrong letter. Press backspace and carry on.';
    else if (start && !finished) say.textContent = ghostHome ? 'The ghost is home. Finish your line!' : 'Go!';
    return right;
  }
  function run(t) {
    if (!start || finished) return;
    const p = Math.min(1, (t - start) / ghostTime());
    place(ghost, p);
    if (p === 1 && !ghostHome) { ghostHome = true; paint(); }
    if (p < 1) raf = requestAnimationFrame(run);
  }
  input.addEventListener('input', () => {
    if (finished) return;
    if (!start && input.value) { start = performance.now(); race.classList.add('running'); raf = requestAnimationFrame(run); }
    const right = paint();
    place(you, right / text.length);
    if (right === text.length) {
      const ms = performance.now() - start, gap = Math.abs(ms - ghostTime()) / 1000, wpm = Math.round(text.length / 5 / (ms / 60000));
      finished = true; cancelAnimationFrame(raf); race.classList.remove('running'); input.disabled = true;
      if (ms < ghostTime()) place(ghost, ms / ghostTime());
      say.textContent = wpm > 250 ? `${wpm} words a minute? On Outghost, the server would refuse that run.` : ms < ghostTime() ? `You win! ${wpm} words a minute, ${gap.toFixed(1)} seconds ahead of the ghost.` : `The ghost wins by ${gap.toFixed(1)} seconds. You typed ${wpm} words a minute.`;
      again.textContent = 'Race again'; again.focus({ preventScroll: true });
    }
  });
  input.addEventListener('paste', (e) => e.preventDefault());
  again.addEventListener('click', () => { n++; reset(true); });
  race.querySelectorAll('[name=pace]').forEach((r) => r.addEventListener('change', () => reset(true)));

  // typing works without clicking the box first, as long as the race is on screen
  let inView = false;
  new IntersectionObserver(([e]) => { inView = e.intersectionRatio > .75; }, { threshold: [0, .75, 1] }).observe(race);
  addEventListener('keydown', (e) => {
    const idle = document.activeElement === document.body || document.activeElement?.name === 'pace';
    if (inView && idle && !finished && !e.metaKey && !e.ctrlKey && !e.altKey && /^[a-z]$/i.test(e.key)) input.focus({ preventScroll: true });
  });
  reset(false);
}

/* ---------- copy the email address ---------- */
{
  const b = byId('copy');
  b.hidden = !navigator.clipboard || !b.dataset.copy;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
    catch { b.textContent = "Couldn't copy"; }
    setTimeout(() => { b.textContent = 'Copy address'; }, 2000);
  });
}
