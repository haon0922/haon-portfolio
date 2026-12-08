'use strict';

const frame = document.querySelector('.essay-frame');
const canvas = document.querySelector('.essay-canvas');
let resizeFrame = 0;
function fitCanvas() {
  resizeFrame = 0;
  canvas.style.transform = `scale(${frame.clientWidth / 1920})`;
  frame.classList.add('is-ready');
}
fitCanvas();
const resize = new ResizeObserver(() => {
  if (!resizeFrame) resizeFrame = requestAnimationFrame(fitCanvas);
});
resize.observe(frame);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.essay-hero');
let heroChangedByUser = false;
function changeHero() {
  heroChangedByUser = true;
  hero.classList.toggle('hero-played');
}
hero.addEventListener('click', changeHero);
hero.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    changeHero();
  }
});
requestAnimationFrame(() => requestAnimationFrame(() => {
  if (!reducedMotion.matches && !heroChangedByUser) hero.classList.add('hero-played');
}));

document.querySelector('.back-to-top').addEventListener('click', () => {
  window.scrollTo({top:0, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
});

const menuToggle = document.querySelector('.essay-menu-toggle');
const menu = document.querySelector('.essay-menu');
const menuClose = document.querySelector('.essay-menu-close');
let previousOverflow = '';
function closeMenu() {
  menu.hidden = true;
  menuToggle.setAttribute('aria-expanded','false');
  document.body.style.overflow = previousOverflow;
  menuToggle.focus({preventScroll:true});
}
menuToggle.addEventListener('click', () => {
  previousOverflow = document.body.style.overflow;
  menu.hidden = false;
  menuToggle.setAttribute('aria-expanded','true');
  document.body.style.overflow = 'hidden';
  menuClose.focus({preventScroll:true});
});
menuClose.addEventListener('click',closeMenu);
menu.addEventListener('keydown',event => {
  if (event.key === 'Escape') { event.preventDefault(); closeMenu(); }
  if (event.key === 'Tab') {
    const focusable = [...menu.querySelectorAll('button,a[href]')];
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
menu.querySelector('a[href="#work-top"]').addEventListener('click',event => {
  event.preventDefault();closeMenu();window.scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'});
});
