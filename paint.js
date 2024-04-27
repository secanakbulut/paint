// small paint app. canvas + a handful of tools.
// undo keeps the last 30 ImageData snapshots, which is plenty for a doodle.

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

const sizeInput = document.getElementById('size');
const sizeLabel = document.getElementById('sizeLabel');
const colorInput = document.getElementById('color');
const paletteEl = document.getElementById('palette');
const undoBtn = document.getElementById('undo');
const clearBtn = document.getElementById('clear');
const downloadBtn = document.getElementById('download');
const toolButtons = document.querySelectorAll('.tool');

const PALETTE = [
  '#1f1f1f', '#ffffff', '#e63946', '#f4a261', '#e9c46a',
  '#2a9d8f', '#264653', '#2b6cb0', '#a06cd5', '#e8a4c4'
];

const MAX_UNDO = 30;
const undoStack = [];

let tool = 'brush';
let drawing = false;
let startX = 0, startY = 0;
let lastX = 0, lastY = 0;
let snapshot = null; // used while previewing line/rect

// fill background white so flood fill has something to compare against
ctx.fillStyle = 'white';
ctx.fillRect(0, 0, canvas.width, canvas.height);

PALETTE.forEach(c => {
  const sw = document.createElement('div');
  sw.className = 'swatch';
  sw.style.background = c;
  sw.addEventListener('click', () => { colorInput.value = c; });
  paletteEl.appendChild(sw);
});

toolButtons.forEach(btn => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});

function setTool(t) {
  tool = t;
  toolButtons.forEach(b => b.classList.toggle('active', b.dataset.tool === t));
  canvas.style.cursor = (t === 'fill') ? 'cell' : 'crosshair';
}

sizeInput.addEventListener('input', () => {
  sizeLabel.textContent = sizeInput.value;
});

undoBtn.addEventListener('click', undo);
clearBtn.addEventListener('click', () => {
  pushUndo();
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
});

downloadBtn.addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = 'paint.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
});

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
    e.preventDefault();
    undo();
    return;
  }
  const map = { b: 'brush', e: 'eraser', l: 'line', r: 'rect', f: 'fill' };
  if (map[e.key]) setTool(map[e.key]);
});

canvas.addEventListener('mousedown', onDown);
canvas.addEventListener('mousemove', onMove);
window.addEventListener('mouseup', onUp);

// touch -> mouse forwarding (basic)
canvas.addEventListener('touchstart', e => { e.preventDefault(); onDown(toMouse(e)); });
canvas.addEventListener('touchmove',  e => { e.preventDefault(); onMove(toMouse(e)); });
canvas.addEventListener('touchend',   e => { e.preventDefault(); onUp(); });

function toMouse(e) {
  const t = e.touches[0] || e.changedTouches[0];
  return { clientX: t.clientX, clientY: t.clientY, target: canvas };
}

function getPos(e) {
  const r = canvas.getBoundingClientRect();
  // canvas may be CSS-scaled, account for that
  const sx = canvas.width / r.width;
  const sy = canvas.height / r.height;
  return {
    x: Math.floor((e.clientX - r.left) * sx),
    y: Math.floor((e.clientY - r.top) * sy)
  };
}

function onDown(e) {
  const { x, y } = getPos(e);
  startX = x; startY = y;
  lastX = x; lastY = y;

  if (tool === 'fill') {
    pushUndo();
    floodFill(x, y, hexToRgba(colorInput.value));
    return;
  }

  pushUndo();
  drawing = true;

  if (tool === 'line' || tool === 'rect') {
    snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } else if (tool === 'brush' || tool === 'eraser') {
    drawDot(x, y);
  }
}

function onMove(e) {
  if (!drawing) return;
  const { x, y } = getPos(e);

  if (tool === 'brush' || tool === 'eraser') {
    drawSegment(lastX, lastY, x, y);
    lastX = x; lastY = y;
  } else if (tool === 'line') {
    ctx.putImageData(snapshot, 0, 0);
    strokeStyle();
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(x, y);
    ctx.stroke();
  } else if (tool === 'rect') {
    ctx.putImageData(snapshot, 0, 0);
    strokeStyle();
    ctx.strokeRect(startX, startY, x - startX, y - startY);
  }
}

function onUp() {
  drawing = false;
  snapshot = null;
}

function strokeStyle() {
  ctx.lineWidth = +sizeInput.value;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = (tool === 'eraser') ? 'white' : colorInput.value;
}

function drawDot(x, y) {
  const r = (+sizeInput.value) / 2;
  ctx.beginPath();
  ctx.fillStyle = (tool === 'eraser') ? 'white' : colorInput.value;
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawSegment(x0, y0, x1, y1) {
  strokeStyle();
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function pushUndo() {
  if (undoStack.length >= MAX_UNDO) undoStack.shift();
  undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
}

function undo() {
  const prev = undoStack.pop();
  if (!prev) return;
  ctx.putImageData(prev, 0, 0);
}

// flood fill, 4-neighbor, stack-based.
// reads the whole image once, walks pixels by index, writes back at the end.
function floodFill(sx, sy, fill) {
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  const startIdx = (sy * w + sx) * 4;
  const target = [d[startIdx], d[startIdx+1], d[startIdx+2], d[startIdx+3]];

  // already the same color, bail (also avoids an infinite loop)
  if (sameColor(target, fill)) return;

  const stack = [[sx, sy]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const i = (y * w + x) * 4;
    if (d[i]   !== target[0]) continue;
    if (d[i+1] !== target[1]) continue;
    if (d[i+2] !== target[2]) continue;
    if (d[i+3] !== target[3]) continue;

    d[i]   = fill[0];
    d[i+1] = fill[1];
    d[i+2] = fill[2];
    d[i+3] = fill[3];

    stack.push([x+1, y]);
    stack.push([x-1, y]);
    stack.push([x, y+1]);
    stack.push([x, y-1]);
  }
  ctx.putImageData(img, 0, 0);
}

function sameColor(a, b) {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

function hexToRgba(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return [r, g, b, 255];
}

// TODO: dotted-line preview while dragging line tool would be nicer
