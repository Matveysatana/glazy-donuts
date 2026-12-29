const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = $('.toggle');
function menu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  $('header nav').classList.toggle('open', open);
}
toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', (e) => {
  if (!toggle.contains(e.target)) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('header nav').classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
for (const dialog of $$('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', (e) => {
    const r = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    )
      dialog.close();
  });
}
function download(name, content) {
  const url = URL.createObjectURL(
    new Blob([content], { type: 'text/plain;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

const flavors = [
  ['berry', 'Berry Pop', 'Strawberry glaze and rainbow crunch', 3.5],
  ['choco', 'Choco Loco', 'Dark ganache and chocolate curls', 4],
  ['green', 'Matcha Nut', 'Matcha icing and roasted pistachios', 4.5],
  ['vanilla', 'Cloud Nine', 'Vanilla bean and dark chocolate ribbons', 3.5],
  ['blue', 'Berry Jam', 'Blueberry glaze and crushed berries', 4],
];
const price = (n) => '$' + n.toFixed(2);
let index = 0;
function show(step) {
  index = (index + step + flavors.length) % flavors.length;
  const [file, title, desc] = flavors[index];
  const img = $('.hero-ring');
  img.src = './assets/' + file + '.webp';
  img.alt = desc;
  $('.pager strong').textContent = title;
  if (!reduced.matches)
    img.animate(
      [
        { opacity: 0.25, transform: 'scale(.82) rotate(14deg)' },
        { opacity: 1, transform: 'scale(1) rotate(-8deg)' },
      ],
      { duration: 480, easing: 'cubic-bezier(.18,.7,.2,1.2)' },
    );
}
$$('.pager button').forEach((b, j) => (b.onclick = () => show(j ? 1 : -1)));
const candy = ['#ff2678', '#36c8ce', '#ffcb19', '#fc4062'];
[
  [5, 22, 43],
  [21, 6, -37],
  [68, 0, 61],
  [94, 41, 21],
  [93, 76, -34],
  [78, 88, 32],
  [7, 82, -24],
  [-4, 65, 64],
  [51, 0, -17],
  [88, 91, 63],
  [23, 93, -53],
  [94, 61, 73],
  [11, 12, 85],
  [-5, 49, -20],
].forEach(([x, y, r], j) => {
  const piece = document.createElement('i');
  piece.style.cssText =
    'left:' +
    x +
    '%;top:' +
    y +
    '%;transform:rotate(' +
    r +
    'deg) scale(' +
    (j % 3 === 0 ? 1.35 : j % 2 ? 0.7 : 1) +
    ');--glaze:' +
    candy[j % 4];
  $('.confetti').append(piece);
});
const cart = $('dialog');
const amounts = flavors.map(() => 0);
const count = () => amounts.reduce((a, b) => a + b, 0);
const total = () =>
  price(amounts.reduce((sum, n, j) => sum + n * flavors[j][3], 0));
$('.shelf').innerHTML = flavors
  .map(
    ([file, name, desc, cost]) =>
      `<article class="product"><img loading="lazy" src="assets/${file}.webp" alt="${name} donut"><h3>${name}</h3><p>${desc}</p><button aria-label="Add ${name} to my box">${price(cost)} <svg class="icon plus" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16M12 4v16"/></svg></button></article>`,
  )
  .join('');
function update() {
  const n = count();
  $('#count').textContent = n;
  $('#capacity').textContent = n
    ? n + ' of 12 donuts'
    : 'Your box is waiting for its first donut.';
  $('.total strong').textContent = total();
  $('#save').disabled = !n;
  $('.continue').textContent =
    n === 12 ? 'Back to the menu' : 'Pick more donuts';
  $('.items').innerHTML = flavors
    .map(([file, name], j) =>
      !amounts[j]
        ? ''
        : `<div class="row"><img src="assets/${file}.webp" alt=""><span>${name}</span><div class="stepper"><button data-id="${j}" data-n="-1" aria-label="Remove one ${name}">−</button>${amounts[j]}<button data-id="${j}" data-n="1" ${n === 12 ? 'disabled' : ''} aria-label="Add one ${name}">+</button></div></div>`,
    )
    .join('');
}
$('.items').onclick = (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const { id, n } = btn.dataset;
  amounts[id] += Number(n);
  update();
  $('.note').textContent = '';
  const next =
    $('.stepper button[data-id="' + id + '"][data-n="' + n + '"]:enabled') ||
    $('.stepper button') ||
    $('.continue');
  next.focus({ preventScroll: true });
};
$$('.product button').forEach(
  (btn, j) =>
    (btn.onclick = () => {
      if (count() >= 12) {
        $('.note').textContent = 'Box full. Remove a donut to make room.';
        cart.showModal();
        return;
      }
      amounts[j]++;
      update();
      $('.note').textContent =
        flavors[j][1] + ' added. ' + count() + ' in your box · ' + total();
      if (!reduced.matches)
        btn.animate(
          [{ background: '#ffe962' }, { background: 'transparent' }],
          { duration: 640 },
        );
    }),
);
$$('[data-box]').forEach((btn) => (btn.onclick = () => cart.showModal()));
$('.continue').onclick = () => {
  cart.close();
  $('#flavors').scrollIntoView();
};
$('#save').onclick = () =>
  download(
    'glazy-box',
    [
      'GLAZY / My box',
      ...flavors
        .map(([, name, , cost], j) =>
          amounts[j]
            ? amounts[j] + ' × ' + name + '   ' + price(amounts[j] * cost)
            : '',
        )
        .filter(Boolean),
      'Total ' + total(),
      'Concept only. No order placed.',
    ].join('\n'),
  );
update();
let setLayer,
  selected = 0;
$$('.layers button').forEach(
  (btn, j) =>
    (btn.onclick = () => {
      selected = j;
      $$('.layers button').forEach((el, i) =>
        el.setAttribute('aria-pressed', j === i),
      );
      setLayer?.(j);
    }),
);
const model = $('.model');
const lazy = new IntersectionObserver(
  async (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    lazy.disconnect();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
    });
    if (!context) return;
    try {
      const { createDonut } = await import('./kitchen.js');
      setLayer = createDonut(model, reduced, context);
      setLayer(selected);
    } catch {
      model.querySelector('img').hidden = false;
    }
  },
  { rootMargin: '400px' },
);
lazy.observe(model);
