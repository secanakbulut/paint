// brush, eraser, line, rect, with undo (snapshot stack).

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

const sizeInput = document.getElementById('size');
const sizeLabel = document.getElementById('sizeLabel');
const colorInput = document.getElementById('color');
const paletteEl = document.getElementById('palette');
const undoBtn = document.getElementById('undo');
const clearBtn = document.getElementById('clear');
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
let snapshot = null;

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

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
    e.preventDefault();
    undo();
  }
});

function getPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: Math.floor(e.clientX - r.left),
    y: Math.floor(e.clientY - r.top)
  };
}

canvas.addEventListener('mousedown', e => {
  const { x, y } = getPos(e);
  startX = x; startY = y;
  lastX = x; lastY = y;
  pushUndo();
  drawing = true;

  if (tool === 'line' || tool === 'rect') {
    snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } else {
    drawDot(x, y);
  }
});

canvas.addEventListener('mousemove', e => {
  if (!drawing) return;
  const { x, y } = getPos(e);

  if (tool === 'brush' || tool === 'eraser') {
    strokeStyle();
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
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
});

window.addEventListener('mouseup', () => {
  drawing = false;
  snapshot = null;
});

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

function pushUndo() {
  if (undoStack.length >= MAX_UNDO) undoStack.shift();
  undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
}

function undo() {
  const prev = undoStack.pop();
  if (!prev) return;
  ctx.putImageData(prev, 0, 0);
}
