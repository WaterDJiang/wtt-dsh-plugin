export async function photo(file) {
  if (!file || file.size > 12 * 1024 * 1024) throw Error('请选择 12 MB 以内的图片');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const k = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * k));
    canvas.height = Math.max(1, Math.round(bitmap.height * k));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.92);
  } finally {
    bitmap.close();
  }
}
export async function crop(url, box) {
  if (
    !url ||
    !Array.isArray(box) ||
    box.length !== 4 ||
    !box.every((v) => Number.isFinite(v) && v >= 0 && v <= 1000)
  )
    return '';
  const [l, t, r, b] = box;
  if (r - l < 5 || b - t < 5) return '';
  const img = new Image();
  img.src = url;
  await img.decode();
  const w = img.naturalWidth / 1000,
    h = img.naturalHeight / 1000;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((r - l) * w);
  canvas.height = Math.ceil((b - t) * h);
  canvas.getContext('2d').drawImage(img, -l * w, -t * h);
  return canvas.toDataURL('image/jpeg', 0.94);
}
export function draw({ kind, a, b, c, flip }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 620;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, 550, 310);
  const ink = '#152b4f',
    blue = '#235bd5';
  function label(s, x, y, col = ink) {
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = col;
    ctx.fillText(s, x, y);
  }
  function line(x, y, u, v, color = ink, width = 1.6) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  if (kind === '直角三角形') {
    const k = Math.min(425 / a, 220 / b),
      dir = flip ? -1 : 1;
    const x = 275 - (dir * a * k) / 2,
      y = 155 + (b * k) / 2,
      u = x + dir * a * k,
      v = y - b * k;
    line(x, y, u, y);
    line(x, y, x, v);
    line(x, v, u, y, blue, 2.5);
    line(x + dir * 10, y, x + dir * 10, y - 10);
    line(x + dir * 10, y - 10, x, y - 10);
    label('A', u + 16 * dir, y + 5);
    label('B', x, v - 11);
    label('C', x - 13 * dir, y + 18);
    label(a, 275, y + 25);
    label(b, x - 22 * dir, 160);
  } else {
    const quad = kind === '二次函数';
    const f = (x) => (quad ? a * x * x + b * x + c : a * x + b);
    const points = Array.from({ length: 601 }, (_, i) => [i / 100 - 3, f(i / 100 - 3)]);
    const lo = Math.min(0, ...points.map((p) => p[1])),
      hi = Math.max(0, ...points.map((p) => p[1]));
    const X = (x) => 275 + 70 * x,
      Y = (y) => 265 - (220 * (y - lo)) / (hi - lo);
    for (let x = -3; x <= 3; x++) {
      line(X(x), 35, X(x), 275, '#e2eaf5', 1);
      label(x, X(x), Y(0) + 20);
    }
    const step = Math.max(1, Math.ceil((hi - lo) / 6));
    for (let i = Math.ceil(lo / step) * step; i <= hi; i += step)
      if (i) {
        line(53, Y(i), 500, Y(i), '#e2eaf5', 1);
        label(i, 30, Y(i) + 5);
      }
    line(50, Y(0), 503, Y(0));
    line(275, 23, 275, 277);
    label('x', 520, Y(0) + 6);
    label('y', 275, 17);
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(X(x), Y(y));
    ctx.strokeStyle = blue;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }
  return canvas.toDataURL('image/png');
}
