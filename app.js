'use strict';

const root = document.documentElement;
const themeToggles = document.querySelectorAll('.theme-switch');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

let themeChanging = false;

function setTheme(light) {
  root.dataset.theme = light ? 'light' : 'dark';
  themeToggles.forEach(toggle => {
    toggle.setAttribute('aria-checked', String(light));
    toggle.setAttribute('aria-label', light ? '다크 모드로 전환' : '화이트 모드로 전환');
  });
  document.querySelector('meta[name="theme-color"]').content = light ? '#f0f0f0' : '#101010';
}

async function changeTheme(event) {
  const toggle = event.currentTarget;
  if (themeChanging) return;
  const light = root.dataset.theme !== 'light';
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
  root.classList.add('theme-changing');
  const transition = document.startViewTransition(() => setTheme(light));
  try {
    await transition.ready;
    const reveal = root.animate(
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
    transition.skipTransition();
    setTheme(light);
  } finally {
    root.classList.remove('theme-changing');
    themeChanging = false;
  }
}

themeToggles.forEach(toggle => toggle.addEventListener('click', changeTheme));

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
