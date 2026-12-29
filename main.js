import { enableRequest, goToRequest } from './request.js';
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

function reveal(selector) {
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          entry.target.animate(
            [
              { opacity: 0, transform: 'translate3d(0,24px,0)' },
              { opacity: 1, transform: 'translate3d(0,0,0)' },
            ],
            { duration: 660, easing: 'cubic-bezier(.18,.7,.22,1)' },
          );
        }
    },
    { threshold: 0.08 },
  );
  $$(selector).forEach((el) => observer.observe(el));
}
function number(value, forms) {
  const form = new Intl.PluralRules('ru-RU').select(value);
  return value + ' ' + forms[form === 'one' ? 0 : form === 'few' ? 1 : 2];
}

import { initAssembly } from './assembly.js';
const flavors = [
  [
    'berry',
    'Клубника',
    'Ягодная глазурь и сахарная посыпка',
    210,
    'Пюре клубники, лимонный сок, сахарная пудра, разноцветная сахарная посыпка.',
    '',
  ],
  [
    'choco',
    'Шоколад',
    'Густой ганаш и тёмная стружка',
    240,
    'Тёмный шоколад, сливки, какао, шоколадная стружка.',
    'Соя.',
  ],
  [
    'green',
    'Фисташка',
    'Чай матча и дроблёная фисташка',
    270,
    'Белый шоколад, матча, фисташковая паста, обжаренные фисташки.',
    'Фисташка, соя.',
  ],
  [
    'vanilla',
    'Ваниль',
    'Ванильный крем и полоски шоколада',
    210,
    'Сливки, ваниль, сахарная пудра и тёмный шоколад.',
    'Соя.',
  ],
  [
    'blue',
    'Черника',
    'Ягодное пюре и черничная крошка',
    240,
    'Пюре черники, лимонный сок, сахарная пудра, сушёная черника.',
    '',
  ],
];
const palettes = [
  ['#ff2678', '#36c8ce', '#ffcb19', '#fc4062'],
  ['#894024', '#ffd886', '#53251c', '#ff9c62'],
  ['#83bc26', '#ffdda2', '#6b7522', '#78bdae'],
  ['#a65731', '#f7e3a7', '#f8564f', '#eeac61'],
  ['#71359b', '#f93c85', '#8361ff', '#b10c46'],
];
let current = 0;
const marks = [
  [5, 22],
  [21, 6],
  [68, 0],
  [94, 41],
  [93, 76],
  [78, 88],
  [7, 82],
  [-4, 65],
  [51, 0],
  [88, 91],
  [23, 93],
  [94, 61],
  [11, 12],
  [-5, 49],
  [40, 89],
  [82, 9],
];
const pieces = marks.map(([x, y]) => {
  const el = document.createElement('i');
  el.style.left = x + '%';
  el.style.top = y + '%';
  $('.confetti').append(el);
  return el;
});
function scatter(first = false) {
  pieces.forEach((piece, j) => {
    const [x, y] = marks[j];
    const angle = 23 + j * 79 + current * 55;
    const end =
      'translate(' +
      Math.round(Math.sin(angle) * 32) +
      '%,' +
      Math.round(Math.cos(angle) * 85) +
      '%) rotate(' +
      angle +
      'deg) scale(' +
      (j % 3 === 0 ? 1.24 : j % 2 ? 0.7 : 1) +
      ')';
    piece.style.setProperty('--glaze', palettes[current][j % 4]);
    piece.style.transform = end;
    if (reduced.matches) return;
    piece.getAnimations().forEach((a) => a.cancel());
    piece.animate(
      [
        {
          transform:
            'translate(' +
            (50 - x) * 6 +
            '%,' +
            (50 - y) * 18 +
            '%) rotate(' +
            (angle - 130) +
            'deg) scale(.1)',
          opacity: 0,
        },
        { transform: end, opacity: 1 },
      ],
      {
        duration: 680,
        delay: (first ? 1150 : 10) + (j % 5) * 36,
        easing: 'cubic-bezier(.18,.85,.26,1.24)',
        fill: 'backwards',
      },
    );
  });
}
scatter(true);
function show(step) {
  current = (current + step + flavors.length) % flavors.length;
  const [file, name, desc] = flavors[current];
  const img = $('.hero-ring');
  img.src = './assets/' + file + '.webp';
  img.alt = desc;
  $('.taste').setAttribute('aria-label', 'Состав пончика «' + name + '»');
  $('.pager strong').textContent = name;
  scatter();
  if (!reduced.matches)
    img.animate(
      [
        {
          transform: 'translateY(14%) rotate(' + -40 * step + 'deg) scale(.65)',
          opacity: 0.1,
        },
        { transform: 'rotate(-8deg)', opacity: 1 },
      ],
      { duration: 520, easing: 'cubic-bezier(.17,.75,.28,1.15)' },
    );
}
$$('.pager button').forEach((btn, j) => (btn.onclick = () => show(j ? 1 : -1)));
const cart = $('#box'),
  detail = $('#detail'),
  limit = 12;
let quantities = flavors.map(() => 0);
const count = () => quantities.reduce((a, b) => a + b, 0);
const price = (n) => n.toLocaleString('ru-RU') + ' ₽';
const total = (arr) =>
  price(arr.reduce((sum, n, j) => sum + n * flavors[j][3], 0));
function saveState() {
  try {
    localStorage.setItem('glazy-v2', JSON.stringify(quantities));
  } catch {}
}
try {
  const list = JSON.parse(localStorage.getItem('glazy-v2'));
  if (
    Array.isArray(list) &&
    list.length === flavors.length &&
    list.every((n) => Number.isInteger(n) && n >= 0) &&
    list.reduce((a, b) => a + b, 0) <= limit
  )
    quantities = list;
} catch {}
const counter = (j) =>
  `<div class="stepper" data-index="${j}"><button data-inc="-1" aria-label="Убрать один пончик «${flavors[j][1]}»">−</button><output>0</output><button data-inc="1" aria-label="Добавить пончик «${flavors[j][1]}»">+</button></div>`;
$('.shelf').innerHTML = flavors
  .map(
    ([file, name, desc, cost], j) => `<article class="product">
<button class="about" aria-label="Состав пончика «${name}»" aria-haspopup="dialog"><img loading="lazy" src="./assets/${file}.webp" alt=""><strong>${name}</strong><span>${desc}</span><u>Состав</u></button>
<div class="purchase"><b>${price(cost)}</b>${counter(j)}</div></article>`,
  )
  .join('');
$('.items').innerHTML = flavors
  .map(
    ([file, name, , cost], j) =>
      `<div class="row"><img src="assets/${file}.webp" alt=""><span>${name}<small>${price(cost)} / шт.</small></span>${counter(j)}</div>`,
  )
  .join('');
let byBox = count() > 1,
  openedFlavor = 0;
function update() {
  syncOrder();
  const n = count();
  $('#count').textContent = n;
  $('#capacity').textContent = n
    ? n +
      ' из 12 · ' +
      (n === limit ? 'коробка полная' : 'можно добавить ещё ' + (limit - n))
    : 'Пока пусто. Выбери первый пончик на витрине.';
  $$('.row').forEach((row, j) => (row.hidden = !quantities[j]));
  $$('.stepper').forEach((el) => {
    const q = quantities[+el.dataset.index];
    el.querySelector('output').value = q;
    el.firstElementChild.disabled = !q;
    el.lastElementChild.disabled = n >= limit;
  });
  $('.total strong').textContent = total(quantities);
  $('.letter').hidden = !n;
  $('.quick span').textContent = 'В коробке ' + n + ' · ' + total(quantities);
  $('.quick').hidden = !n || !pastHeader || atOrder;
  $('#save').disabled = !n;
  $('.pair-add').disabled = n === limit;
  $('.note').textContent =
    n === limit
      ? 'Коробка полная. Убери один пончик, чтобы положить другой.'
      : n
        ? 'В коробке ' + n + ' из 12 на ' + total(quantities)
        : '';
  $('#kit-note').textContent = n
    ? 'Выбранный набор заменит то, что сейчас в коробке.'
    : 'После добавления можно поменять вкусы и подписать открытку.';
  renderKit();
}
function change(j, d) {
  if ((count() >= limit && d > 0) || quantities[j] + d < 0) return;
  quantities[j] += d;
  if (!count()) byBox = false;
  saveState();
  update();
  if (!reduced.matches)
    $$('.stepper[data-index="' + j + '"] output').forEach((el) =>
      el.animate(
        [
          { transform: 'scale(1.55)', color: '#dc1556' },
          { transform: 'scale(1)' },
        ],
        { duration: 320 },
      ),
    );
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-inc]');
  if (!btn) return;
  change(+btn.parentElement.dataset.index, +btn.dataset.inc);
  if (cart.open && btn.closest('.row').hidden)
    (
      cart.querySelector('.row:not([hidden]) button:enabled') || $('.continue')
    ).focus();
});
function openDetails(j) {
  openedFlavor = j;
  const [file, name, desc, cost, toppings, extra] = flavors[j];
  $('#detail img').src = 'assets/' + file + '.webp';
  $('#detail img').alt = name;
  $('#detail-title').textContent = name;
  $('#profile').textContent = desc;
  $('#recipe').textContent =
    'Мука, молоко, яйца, масло, сахар, соль, дрожжи. ' + toppings;
  $('#allergy').textContent =
    'Аллергены — пшеница, молоко, яйца. ' +
    extra +
    ' Возможны следы орехов и сои.';
  $('.detail-qty').innerHTML = '<b>' + price(cost) + '</b>' + counter(j);
  update();
  detail.showModal();
}
$('.taste').onclick = () => openDetails(current);
$$('.about').forEach((btn, j) => (btn.onclick = () => openDetails(j)));
$$('[data-box]').forEach((btn) => (btn.onclick = () => cart.showModal()));
$('.continue').onclick = () => {
  cart.close();
  $('#flavors').scrollIntoView();
};
$('#save').onclick = () =>
  download(
    'Моя коробка',
    [
      'ГЛЕЙЗИ · Моя коробка',
      ...flavors
        .map(([, name, , cost], j) =>
          quantities[j]
            ? name + ' × ' + quantities[j] + ' — ' + price(quantities[j] * cost)
            : '',
        )
        .filter(Boolean),
      'Итого ' + total(quantities),
      $('.letter input').value,
      'Концепт. Заказ не оформлен.',
    ].join('\n'),
  );
const sets = [
  ['На двоих', [1, 1, 0, 0, 0]],
  ['В подарок', [2, 1, 1, 1, 1]],
  ['На всех', [3, 3, 2, 2, 2]],
];
let activeKit = 1,
  pastHeader = false,
  atOrder = false;
$('.kit-options').innerHTML = sets
  .map(
    ([title, list]) =>
      '<button>' + title + ' · ' + list.reduce((a, b) => a + b) + '</button>',
  )
  .join('');
function renderKit() {
  const list = sets[activeKit][1];
  $$('.kit-options button').forEach((b, j) =>
    b.setAttribute('aria-pressed', j === activeKit),
  );
  $('#contents').textContent = list
    .map((q, j) => (q ? flavors[j][1] + ' × ' + q : ''))
    .filter(Boolean)
    .join(', ');
  $('#kit').textContent =
    (count() ? 'Заменить набор' : 'В коробку') + ' · ' + total(list);
}
$$('.kit-options button').forEach(
  (b, j) =>
    (b.onclick = () => {
      activeKit = j;
      renderKit();
    }),
);
$('#kit').onclick = () => {
  byBox = true;
  quantities = [...sets[activeKit][1]];
  saveState();
  update();
  cart.showModal();
};
const pairs = [
  [1, 'Горчинка эспрессо подчёркивает вкус какао в тёмной стружке.'],
  [4, 'Кислинка черники уравновешивает мягкую молочную пену.'],
  [2, 'Травянистая нота матча и хруст фисташки поддерживают вкус чая.'],
];
function pair(j) {
  const [k, reason] = pairs[j];
  $$('.drinks button').forEach((b, n) =>
    b.setAttribute('aria-pressed', j === n),
  );
  $('.pick img').src = 'assets/' + flavors[k][0] + '.webp';
  $('.pick h3').textContent = flavors[k][1];
  $('.pick p').textContent = reason;
  $('.pair-add').textContent = 'Добавить за ' + price(flavors[k][3]);
  $('.pair-add').onclick = () => change(k, 1);
  if (!reduced.matches)
    $('.pick img').animate(
      [{ transform: 'rotate(-20deg) scale(.75)' }, { transform: 'rotate(0)' }],
      { duration: 450 },
    );
}
$$('.drinks button').forEach((btn, j) => (btn.onclick = () => pair(j)));
pair(0);
const gift = $('#gift-field input'),
  letter = $('.letter input');
const modes = $$('.order-modes button');
const checkout = $('#checkout');
const orderFlavors = $('#order-list');
orderFlavors.innerHTML = flavors
  .map(
    ([file, name, , cost], j) =>
      '<div><img loading="lazy" src="./assets/' +
      file +
      '.webp" alt=""><span>' +
      name +
      '</span><b>' +
      price(cost) +
      '</b>' +
      counter(j) +
      '</div>',
  )
  .join('');
// Stepper buttons are shared with the cart and must never submit the form.
orderFlavors.querySelectorAll('button').forEach((btn) => (btn.type = 'button'));
gift.oninput = () => {
  letter.value = gift.value;
};
letter.oninput = () => {
  gift.value = letter.value;
  if (letter.value) {
    byBox = true;
    syncOrder();
  }
};
function syncOrder() {
  const n = count();
  $('#order-error').textContent = '';
  checkout.disabled = !n;
  $('#one-order').textContent = quantities[openedFlavor]
    ? 'К оформлению'
    : 'Добавить и оформить';
  $('#one-order').disabled = !quantities[openedFlavor] && n === limit;
  if ($('#one-order').disabled)
    $('#one-order').textContent = 'Коробка заполнена';
  modes.forEach((btn, j) =>
    btn.setAttribute('aria-pressed', j === Number(byBox)),
  );
  $('#gift-field').hidden = !byBox;
  $('.receipt h3').textContent = byBox ? 'Подарочная коробка' : 'Твой заказ';
  $('#order-summary').textContent = n
    ? number(n, ['пончик', 'пончика', 'пончиков']) +
      (byBox ? ' · С открыткой по желанию' : ' · В бумажном пакете')
    : 'Выбери вкусы и количество';
  $('.payline strong').textContent = total(quantities);
}
modes.forEach(
  (btn, i) =>
    (btn.onclick = () => {
      byBox = !!i;
      syncOrder();
    }),
);
checkout.onclick = () => {
  if (count() > 1 || letter.value) byBox = true;
  syncOrder();
  goToRequest(cart);
};
$('#one-order').onclick = () => {
  if (!quantities[openedFlavor]) change(openedFlavor, 1);
  goToRequest(detail);
};
enableRequest({
  validate() {
    if (count()) return true;
    $('#order-error').textContent = 'Добавь хотя бы один пончик';
    $('#order-list [data-inc="1"]').focus();
    return false;
  },
  summary: () =>
    (byBox ? 'В коробке' : 'Поштучно') +
    ' · ' +
    flavors
      .flatMap(([, name], i) =>
        quantities[i] ? [name + ' × ' + quantities[i]] : [],
      )
      .join(', ') +
    '\nСамовывоз · ' +
    $('#pickup').value.toLowerCase() +
    '\nИтого ' +
    total(quantities),
  reset() {
    quantities.fill(0);
    byBox = false;
    gift.value = letter.value = '';
    saveState();
    update();
  },
});
update();
new IntersectionObserver(([e]) => {
  pastHeader = !e.isIntersecting;
  $('.quick').hidden = !count() || !pastHeader || atOrder;
}).observe($('.hero'));
new IntersectionObserver(([entry]) => {
  atOrder = entry.isIntersecting;
  $('.quick').hidden = !count() || !pastHeader || atOrder;
}).observe($('#order'));
reveal('.intro,.product,.sets>div,.hands>div,.pick,.pick-order h2,.receipt');
initAssembly(reduced);
