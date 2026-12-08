'use strict';
// Preserve the original presentation proportions without any work on scroll.
const frame = document.querySelector('.ride-frame');
const canvas = document.querySelector('.ride-canvas');
let resizeFrame = 0;
function fitCanvas() {
  resizeFrame = 0;
  canvas.style.transform = `scale(${frame.getBoundingClientRect().width / 1920})`;
  frame.classList.add('is-ready');
}
fitCanvas();
new ResizeObserver(() => {
  if (!resizeFrame) resizeFrame = requestAnimationFrame(fitCanvas);
}).observe(frame);
