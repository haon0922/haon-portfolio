(() => {
  const root = document.querySelector('.off-presentation');
  if (!root) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const card = root.querySelector('#onoffCard');
  const label = root.querySelector('#stateLabel');
  const text = root.querySelector('#stateText');
  const description = root.querySelector('#stateDesc');
  const image = root.querySelector('#stateImage');
  const timers = new Set();
  let cardVisible = false;

  const cancelTimers = () => {
    timers.forEach(clearTimeout);
    timers.clear();
  };
  const later = (callback, delay) => {
    const id = setTimeout(() => {
      timers.delete(id);
      callback();
    }, delay);
    timers.add(id);
  };
  const showState = off => {
    label.textContent = off ? 'OFF' : 'ON';
    label.className = `state-label ${off ? 'off' : 'on'}`;
    text.textContent = off ? '다시 들리는 순간' : '이어폰 속 세상';
    description.textContent = off
      ? '잊고 있던 소리들이 다시 돌아옵니다.'
      : '주변의 소리는 점점 희미해집니다.';
    image.src = off ? 'images/hero-off.webp' : 'images/hero.webp';
    image.alt = off ? '이어폰을 벗고 주변을 바라보는 주인공' : '이어폰을 착용한 주인공';
    card.classList.remove('fade');
  };

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.target.classList.toggle('show', entry.isIntersecting));
  }, { threshold: 0.12 });
  root.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));
  if (!reducedMotion.matches) root.classList.add('off-motion');

  const cardObserver = new IntersectionObserver(entries => {
    const visible = entries[0].isIntersecting;
    if (visible === cardVisible) return;
    cardVisible = visible;
    cancelTimers();
    if (!visible) {
      showState(false);
      return;
    }
    if (reducedMotion.matches) {
      showState(true);
      return;
    }
    later(() => {
      card.classList.add('fade');
      later(() => showState(true), 1500);
    }, 2000);
  }, { threshold: 0.6 });
  cardObserver.observe(card);

  reducedMotion.addEventListener('change', () => {
    cancelTimers();
    root.classList.toggle('off-motion', !reducedMotion.matches);
    showState(cardVisible && reducedMotion.matches);
  });
})();
