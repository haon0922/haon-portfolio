// Restore the mode before the page is painted, including internal work pages.
(() => {
  let theme = 'dark';
  try {
    const saved = sessionStorage.getItem('portfolio-theme');
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch { /* Storage may be disabled; the default mode remains available. */ }
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'light' ? '#f0f0f0' : '#101010';
})();
