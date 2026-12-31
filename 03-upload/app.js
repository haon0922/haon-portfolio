'use strict';

const root = document.documentElement;
const themeToggles = document.querySelectorAll('.theme-switch');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

let themeChanging = false;
let themeDragging = false;

function setTheme(light) {
  root.dataset.theme = light ? 'light' : 'dark';
  try { sessionStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
  themeToggles.forEach(toggle => {
    toggle.style.removeProperty('--drag-position');
    toggle.setAttribute('aria-checked', String(light));
    toggle.setAttribute('aria-label', light ? '다크 모드로 전환' : '화이트 모드로 전환');
  });
  document.querySelector('meta[name="theme-color"]').content = light ? '#f0f0f0' : '#101010';
  syncCursorLight();
}

async function changeTheme(toggle, light) {
  if (themeChanging) return;
  if (light === (root.dataset.theme === 'light')) {
    toggle.style.removeProperty('--drag-position');
    return;
  }
  if (motion.matches || !document.startViewTransition) {
    setTheme(light);
    return;
  }

  // Both pointer and keyboard activation reveal from the toggle's center.
  const rect = toggle.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  themeChanging = true;
  stopCursorLightFrame();
  root.classList.add('theme-changing');
  let transition;
  let reveal;
  try {
    transition = document.startViewTransition(() => setTheme(light));
    await transition.ready;
    reveal = root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      {
        duration: 1100,
        easing: 'cubic-bezier(.4,0,.2,1)',
        fill: 'both',
        pseudoElement: '::view-transition-new(root)'
      }
    );
    await reveal.finished;
    await transition.finished;
  } catch {
    // A skipped snapshot still completes the requested theme change.
    transition?.skipTransition();
    setTheme(light);
  } finally {
    // Filling animations otherwise retain their effect after playback ends.
    reveal?.cancel();
    root.classList.remove('theme-changing');
    themeChanging = false;
    syncCursorLight();
  }
}

function setupThemeToggle(toggle) {
  let drag = null;
  let suppressClick = false;
  let dragFrame = 0;
  let pendingProgress = 0;

  function paintDrag() {
    dragFrame = 0;
    if (drag) toggle.style.setProperty('--drag-position', `${pendingProgress * 136}%`);
  }

  function dragProgress(event) {
    const distance = event.clientX - drag.startX;
    return Math.min(1, Math.max(0, drag.startProgress + distance / drag.travel));
  }

  function clearDrag() {
    const pointerId = drag.pointerId;
    cancelAnimationFrame(dragFrame);
    dragFrame = 0;
    drag = null;
    themeDragging = false;
    toggle.classList.remove('is-dragging');
    if (toggle.hasPointerCapture(pointerId)) toggle.releasePointerCapture(pointerId);
    syncCursorLight();
  }

  toggle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || themeChanging || drag) return;
    suppressClick = false;
    const track = toggle.getBoundingClientRect();
    const knob = toggle.querySelector('.switch-knob').getBoundingClientRect();
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startProgress: root.dataset.theme === 'light' ? 1 : 0,
      travel: Math.max(1, track.width * .88 - knob.width),
      moved: false
    };
    themeDragging = true;
    stopCursorLightFrame();
    toggle.setPointerCapture(event.pointerId);
  });

  toggle.addEventListener('pointermove', event => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.abs(event.clientX - drag.startX) > 4) {
      drag.moved = true;
      toggle.classList.add('is-dragging');
    }
    if (!drag.moved) return;
    event.preventDefault();
    pendingProgress = dragProgress(event);
    if (!dragFrame) dragFrame = requestAnimationFrame(paintDrag);
  });

  toggle.addEventListener('pointerup', event => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const moved = drag.moved || Math.abs(event.clientX - drag.startX) > 4;
    const light = dragProgress(event) >= .5;
    clearDrag();
    if (!moved) return;
    // A completed drag must not also trigger the button's native click.
    suppressClick = true;
    changeTheme(toggle, light);
  });

  function cancelDrag(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    clearDrag();
    toggle.style.removeProperty('--drag-position');
    suppressClick = true;
  }
  toggle.addEventListener('pointercancel', cancelDrag);
  toggle.addEventListener('lostpointercapture', cancelDrag);

  toggle.addEventListener('click', event => {
    if (suppressClick && event.detail !== 0) {
      suppressClick = false;
      event.preventDefault();
      return;
    }
    suppressClick = false;
    changeTheme(toggle, root.dataset.theme !== 'light');
  });

  toggle.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (drag) return;
    changeTheme(toggle, event.key === 'ArrowRight');
  });
}

themeToggles.forEach(setupThemeToggle);

const cursorLight = document.body;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
let pointerPresent = false;
let pointerX = 0;
let pointerY = 0;
let lightX = 0;
let lightY = 0;
let lightFrame = 0;

function stopCursorLightFrame() {
  cancelAnimationFrame(lightFrame);
  lightFrame = 0;
}

function paintCursorLight() {
  lightFrame = 0;
  if (themeChanging || themeDragging || !pointerPresent || !finePointer.matches ||
      root.dataset.theme !== 'light' || document.hidden) return;
  const easing = motion.matches ? 1 : .2;
  lightX += (pointerX - lightX) * easing;
  lightY += (pointerY - lightY) * easing;
  cursorLight.style.setProperty('--light-x', `${lightX}px`);
  cursorLight.style.setProperty('--light-y', `${lightY}px`);
  if (Math.abs(pointerX - lightX) + Math.abs(pointerY - lightY) > .2) {
    lightFrame = requestAnimationFrame(paintCursorLight);
  }
}

function syncCursorLight() {
  const active = pointerPresent && finePointer.matches && root.dataset.theme === 'light';
  if (!active) {
    if (cursorLight.classList.contains('cursor-light-active')) cursorLight.classList.remove('cursor-light-active');
    stopCursorLightFrame();
    return;
  }
  if (!cursorLight.classList.contains('cursor-light-active')) {
    lightX = pointerX;
    lightY = pointerY;
    cursorLight.style.setProperty('--light-x', `${lightX}px`);
    cursorLight.style.setProperty('--light-y', `${lightY}px`);
    cursorLight.classList.add('cursor-light-active');
  }
  // Keep the background still while a full-screen snapshot or knob drag is running.
  if (themeChanging || themeDragging) {
    stopCursorLightFrame();
    return;
  }
  if (!lightFrame) lightFrame = requestAnimationFrame(paintCursorLight);
}

function trackLightPointer(event) {
  if (event.pointerType === 'touch') return;
  pointerPresent = true;
  pointerX = event.clientX;
  pointerY = event.clientY;
  if (root.dataset.theme === 'light' && !themeChanging && !themeDragging) syncCursorLight();
}

function hideCursorLight() {
  pointerPresent = false;
  syncCursorLight();
}
window.addEventListener('pointermove', trackLightPointer, { passive: true });
window.addEventListener('pointerdown', trackLightPointer, { passive: true });
document.addEventListener('pointerleave', hideCursorLight);
window.addEventListener('blur', hideCursorLight);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hideCursorLight();
});
finePointer.addEventListener('change', syncCursorLight);

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    const id = target.id;
    const offset = id === 'home' ? 0 : document.querySelector('.site-header').getBoundingClientRect().height + 16;
    const top = id === 'home' ? 0 : target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: motion.matches ? 'instant' : 'smooth' });
    history.replaceState(null, '', '#' + id);
    if (id !== 'home') {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });
});

if ('IntersectionObserver' in window && !motion.matches) {
  document.body.classList.add('motion-ready');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  }, { threshold: .08, rootMargin: '0px 0px -3% 0px' });
  // Reset off screen, beyond the 30px reveal movement, to avoid edge flicker.
  const resetObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) entry.target.classList.remove('is-visible');
    });
  }, { rootMargin: '64px 0px 64px 0px' });
  document.querySelectorAll('.reveal').forEach(element => {
    observer.observe(element);
    resetObserver.observe(element);
  });
}

const heroTitle = document.querySelector('.hero-title');
const hero = document.querySelector('.hero');
let frame = 0;
function paintScroll() {
  frame = 0;
  if (motion.matches) return;
  if (window.scrollY < hero.offsetHeight) {
    heroTitle.style.setProperty('--hero-drift', Math.min(window.scrollY * .14, 110) + 'px');
  }

}
function scheduleScroll() { if (!frame) frame = requestAnimationFrame(paintScroll); }
window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll, { passive: true });
paintScroll();

// Align the switch and its accessible state with the mode restored in the head.
setTheme(root.dataset.theme === 'light');
