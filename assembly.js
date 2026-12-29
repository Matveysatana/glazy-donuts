// Native scroll keeps the scene reversible and lets touch users leave it normally.
export function initAssembly(reduced) {
  const section = document.querySelector('#kitchen');
  const host = section.querySelector('.model');
  const steps = Array.from(section.querySelectorAll('li'));
  const tall = matchMedia('(min-height:560px)');
  let draw,
    frame = 0,
    active = false,
    previous = -1;
  function sync() {
    frame = 0;
    const animated = active && !reduced.matches && tall.matches;
    section.classList.toggle('scroll', animated);
    let progress = 1;
    if (animated) {
      const rect = section.getBoundingClientRect();
      progress = Math.min(
        1,
        Math.max(
          0,
          -rect.top / (rect.height - section.firstElementChild.offsetHeight),
        ),
      );
    }
    const step = progress < 0.29 ? 0 : progress < 0.63 ? 1 : 2;
    steps.forEach((el, i) => el.classList.toggle('active', i === step));
    if (previous === progress) return;
    previous = progress;
    section.style.setProperty('--progress', progress);
    draw?.(progress);
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  // Reserve the sticky section before a navigation link can scroll past it.
  // The actual model and its renderer are still loaded only on approach.
  if (!('IntersectionObserver' in window) || !window.WebGL2RenderingContext)
    return;
  section.classList.toggle('scroll', !reduced.matches && tall.matches);
  const observer = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
      });
      if (!context) {
        section.classList.remove('scroll');
        return;
      }
      try {
        const { build } = await import('./kitchen.js');
        draw = build(host, context);
        active = true;
        previous = -1;
        sync();
        addEventListener('scroll', request, { passive: true });
        addEventListener('resize', request);
        reduced.addEventListener('change', request);
        tall.addEventListener('change', request);
        canvas.addEventListener('webglcontextlost', () => {
          active = false;
          draw = null;
          canvas.hidden = true;
          host.querySelector('img').hidden = false;
          host.querySelector('figcaption').hidden = true;
          sync();
        });
      } catch (error) {
        section.classList.remove('scroll');
        console.warn('Трёхмерная сцена недоступна', error);
      }
    },
    { rootMargin: '850px' },
  );
  observer.observe(section);
}
