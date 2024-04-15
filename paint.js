// basic brush. mousedown to start, drag to draw.

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const colorInput = document.getElementById('color');

let drawing = false;
let lastX = 0, lastY = 0;

ctx.fillStyle = 'white';
ctx.fillRect(0, 0, canvas.width, canvas.height);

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
});

canvas.addEventListener('mousemove', e => {
  if (!drawing) return;
  const { x, y } = getPos(e);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = colorInput.value;
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(x, y);
  ctx.stroke();
  lastX = x; lastY = y;
});

window.addEventListener('mouseup', () => {
  drawing = false;
});
