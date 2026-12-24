// Shrinks a photo in the visitor's browser. Nothing is sent anywhere.
const $ = (id) => document.getElementById(id);
const canvas = $('photo'), out = $('result'), quality = $('quality');
const ctx = canvas.getContext('2d');
let originalSize = 0, run = 0;

const size = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const toBlob = (type, q) => new Promise((done) => canvas.toBlob(done, type, q));

async function shrink() {
  const id = ++run;
  const started = performance.now();
  const blob = await toBlob('image/jpeg', quality.value / 100);
  if (id !== run || !blob) return; // a newer change is already running
  const ms = Math.max(1, Math.round(performance.now() - started));
  const saved = Math.round((1 - blob.size / originalSize) * 100);
  out.textContent = saved > 0
    ? `${size(originalSize)} → ${size(blob.size)}, ${saved}% smaller, in ${ms} ms. Nothing was uploaded.`
    : `Already small: ${size(originalSize)}. A lower quality would shrink it further.`;
}

async function sample() {
  canvas.width = 1280; canvas.height = 800;
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, '#1d4f63'); sky.addColorStop(.55, '#e9a06b'); sky.addColorStop(1, '#f6d9a8');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#fff1cf'; ctx.beginPath(); ctx.arc(880, 330, 58, 0, 7); ctx.fill();
  [['#7c6f7d', 430, 150, 1.1], ['#4b5a68', 530, 120, 2.3], ['#1f3b40', 640, 85, 4.2]].forEach(([colour, y, h, s]) => {
    ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(0, 800);
    for (let x = 0; x <= 1280; x += 8) {
      ctx.lineTo(x, y - h * Math.abs(Math.sin(x * .0031 * s + s)) - h * .3 * Math.abs(Math.sin(x * .013 + s)));
    }
    ctx.lineTo(1280, 800); ctx.fill();
  });
  const px = ctx.getImageData(0, 0, 1280, 800); // light grain, like a real photo
  for (let i = 0; i < px.data.length; i += 4) {
    const n = (Math.random() - .5) * 16;
    px.data[i] += n; px.data[i + 1] += n; px.data[i + 2] += n;
  }
  ctx.putImageData(px, 0, 0);
  originalSize = (await toBlob('image/png')).size;
  shrink();
}

$('file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const id = ++run; // cancels any older result still on its way
  try {
    const image = await createImageBitmap(file);
    if (id !== run) return;
    const scale = Math.min(1, 4000 / Math.max(image.width, image.height));
    canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    originalSize = file.size;
    shrink();
  } catch {
    if (id !== run) return;
    out.textContent = "This browser can't open that file. Try a JPG or PNG, or use PdfPixelKit, which also opens iPhone HEIC photos.";
  }
  e.target.value = '';
});
$('sample').addEventListener('click', sample);
quality.addEventListener('input', shrink);
sample();
