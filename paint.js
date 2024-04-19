// brush + eraser, with size and a quick-pick palette.

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

const sizeInput = document.getElementById('size');
const sizeLabel = document.getElementById('sizeLabel');
const colorInput = document.getElementById('color');
const paletteEl = document.getElementById('palette');
const clearBtn = document.getElementById('clear');
const toolButtons = document.querySelectorAll('.tool');

const PALETTE = [
  '#1f1f1f', '#ffffff', '#e63946', '#f4a261', '#e9c46a',
  '#2a9d8f', '#264653', '#2b6cb0', '#a06cd5', '#e8a4c4'
];

let tool = 'brush';
let drawing = false;
let lastX = 0, lastY = 0;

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

clearBtn.addEventListener('click', () => {
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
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
  drawing = true;
  lastX = x; lastY = y;
  // single-click dot
  drawDot(x, y);
});

canvas.addEventListener('mousemove', e => {
  if (!drawing) return;
  const { x, y } = getPos(e);
  ctx.lineWidth = +sizeInput.value;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = (tool === 'eraser') ? 'white' : colorInput.value;
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(x, y);
  ctx.stroke();
  lastX = x; lastY = y;
});

window.addEventListener('mouseup', () => {
  drawing = false;
});

function drawDot(x, y) {
  const r = (+sizeInput.value) / 2;
  ctx.beginPath();
  ctx.fillStyle = (tool === 'eraser') ? 'white' : colorInput.value;
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
