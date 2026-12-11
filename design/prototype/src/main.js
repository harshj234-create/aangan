import './styles.css';
import { createIcons, icons } from 'lucide';
import confetti from 'canvas-confetti';
import { copy } from './i18n.js';
import { makers } from './data.js';
import { courtyardMark, wordmark } from './mark.js';

const state = {
  lang: localStorage.getItem('aanganLang') || 'en',
  tab: 'home',
  makerId: null,
  query: '',
  orders: JSON.parse(localStorage.getItem('aanganOrders') || '[]'),
  toast: '',
};

function t() {
  return copy[state.lang];
}

function rupees(n) {
  return `₹${n}`;
}

function paintIcons() {
  createIcons({ icons });
}

function toast(msg) {
  state.toast = msg;
  render();
  setTimeout(() => {
    if (state.toast === msg) {
      state.toast = '';
      render();
    }
  }, 2400);
}

function saveOrders() {
  localStorage.setItem('aanganOrders', JSON.stringify(state.orders));
}

function setLang(next) {
  state.lang = next;
  localStorage.setItem('aanganLang', next);
  document.documentElement.lang = next;
  render();
}

function tabBar() {
  const c = t();
  const items = [
    ['home', 'home', c.home],
    ['explore', 'search', c.explore],
    ['request', 'plus', c.request],
    ['orders', 'scroll-text', c.orders],
    ['you', 'user', c.you],
  ];
  return `
    <nav class="tab-bar grid grid-cols-5">
      ${items.map(([id, icon, label]) => `
        <button type="button" data-tab="${id}" class="flex flex-col items-center gap-1 py-1 ${state.tab === id ? 'text-emerald' : 'text-inkMuted'}">
          <i data-lucide="${icon}" class="w-[22px] h-[22px]" stroke-width="1.5"></i>
          <span class="text-[11px] font-semibold ${state.tab === id ? 'text-emerald' : 'text-inkMuted'}">${label}</span>
        </button>
      `).join('')}
    </nav>
  `;
}

function makerCard(m) {
  const c = t();
  const lang = state.lang;
  return `
    <button type="button" data-maker="${m.id}" class="w-full text-left">
      <div class="flex gap-4 py-4">
        <div class="w-[72px] h-[72px] rounded-tile shrink-0 flex items-center justify-center" style="background:${m.tile}">
          ${courtyardMark({ className: 'w-8 h-8 opacity-40' })}
        </div>
        <div class="min-w-0 flex-1">
          <div class="font-display text-headline-sm text-ink">${m.name[lang]}</div>
          <div class="text-body-sm text-inkMuted">${m.craft[lang]} · ${m.walk} ${c.minutes}</div>
          <div class="text-body-sm text-saffronInk mt-1">${c.from} ${rupees(m.from)}</div>
        </div>
      </div>
      <hr class="hairline">
    </button>
  `;
}

function screenHome() {
  const c = t();
  return `
    <section class="relative bg-emerald text-ivory px-margin pt-8 pb-10 overflow-hidden">
      ${courtyardMark({ onEmerald: true, className: 'ornament' })}
      <div class="relative flex items-start justify-between gap-3">
        ${wordmark({ onEmerald: true })}
        <button type="button" id="langToggle" class="text-saffronSoft text-sm font-semibold underline underline-offset-4 shrink-0">${c.lang}</button>
      </div>
      <p class="relative mt-3 text-body-sm text-mistOnEmerald">${c.society}</p>
      <h1 class="relative mt-8 text-display max-w-[14ch]">
        ${c.taglineBefore}<em class="accent">${c.taglineAccent}</em>
      </h1>
      <label class="relative block mt-8">
        <span class="sr-only">${c.search}</span>
        <input class="field bg-ivory text-ink" id="homeSearch" placeholder="${c.search}" value="${state.query}">
      </label>
    </section>
    <section class="px-margin py-8">
      <div class="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        ${c.categories.map((cat) => `
          <button type="button" data-cat="${cat}" class="shrink-0 rounded-full border border-line px-4 h-9 text-body-sm font-semibold text-ink">${cat}</button>
        `).join('')}
      </div>
      <p class="label-line mt-8">${c.how}</p>
      <ol class="mt-4">
        ${[c.step1, c.step2, c.step3].map((step, i) => `
          <li class="flex gap-4 py-4 ${i ? 'border-t border-line' : ''}">
            <span class="font-display italic text-saffron w-10">0${i + 1}</span>
            <span class="text-body-lg text-ink">${step}</span>
          </li>
        `).join('')}
      </ol>
      <p class="label-line mt-10">${c.nearby}</p>
      <div class="mt-2">${makers.map(makerCard).join('')}</div>
    </section>
  `;
}

function screenExplore() {
  const c = t();
  const q = state.query.trim().toLowerCase();
  const list = makers.filter((m) => {
    if (!q) return true;
    return [m.name.en, m.name.hi, m.craft.en, m.craft.hi, m.cat].join(' ').toLowerCase().includes(q);
  });
  return `
    <header class="px-margin pt-8 pb-4">
      <h1 class="text-headline-lg">${c.explore}</h1>
      <input class="field mt-4" id="exploreSearch" placeholder="${c.search}" value="${state.query}">
    </header>
    <div class="px-margin pb-8">${list.map(makerCard).join('') || `<p class="text-inkMuted py-10">${c.emptyOrders}</p>`}</div>
  `;
}

function screenRequest() {
  const c = t();
  return `
    <header class="px-margin pt-8 pb-2">
      <h1 class="text-headline-lg">${c.request}</h1>
      <p class="text-inkMuted mt-2">${c.postCta}</p>
    </header>
    <form id="requestForm" class="px-margin py-6 space-y-5 pb-28">
      <div>
        <label class="block text-body-sm font-semibold mb-2">${c.needLabel}</label>
        <textarea class="field" name="need" required placeholder="${c.needPh}"></textarea>
      </div>
      <div>
        <label class="block text-body-sm font-semibold mb-2">${c.whenLabel}</label>
        <input class="field" type="date" name="when" required>
      </div>
      <div>
        <label class="block text-body-sm font-semibold mb-2">${c.notesLabel}</label>
        <input class="field" name="notes">
      </div>
      <button class="btn-primary" type="submit">${c.send}</button>
    </form>
  `;
}

function screenOrders() {
  const c = t();
  if (!state.orders.length) {
    return `
      <div class="px-margin py-20 text-center">
        <div class="mx-auto w-16 opacity-30">${courtyardMark({ className: 'w-16 h-16 mx-auto' })}</div>
        <p class="font-display text-headline-sm mt-6">${c.emptyOrders}</p>
        <button type="button" data-tab="request" class="link-arrow mt-6 text-emerald">${c.request}</button>
      </div>
    `;
  }
  return `
    <header class="px-margin pt-8"><h1 class="text-headline-lg">${c.orders}</h1></header>
    <ul class="px-margin py-4">
      ${state.orders.map((o) => `
        <li class="py-5 border-b border-line">
          <div class="flex justify-between gap-3">
            <p class="font-display text-headline-sm">${o.need}</p>
            <span class="status-wait text-[11px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full h-fit">${o.status}</span>
          </div>
          <p class="text-body-sm text-inkMuted mt-1">${o.when}</p>
        </li>
      `).join('')}
    </ul>
  `;
}

function screenYou() {
  const c = t();
  return `
    <header class="px-margin pt-8">
      ${wordmark()}
      <p class="text-inkMuted mt-4">${c.society}</p>
      <span class="inline-block mt-3 status-ok text-[11px] font-semibold uppercase tracking-wide px-3 py-1 rounded-full">${c.verified}</span>
    </header>
    <div class="px-margin py-10 space-y-4">
      <a class="link-arrow text-emerald" href="/admin.html">${c.ops} →</a>
      <button type="button" id="langToggle" class="block text-saffronInk font-semibold underline underline-offset-4">${c.lang}</button>
    </div>
  `;
}

function screenMaker() {
  const c = t();
  const m = makers.find((x) => x.id === state.makerId);
  if (!m) return screenHome();
  const lang = state.lang;
  return `
    <header class="px-margin pt-6">
      <button type="button" data-tab="home" class="link-arrow text-emerald text-sm">←</button>
    </header>
    <div class="px-margin pt-4 pb-24">
      <div class="h-44 rounded-card flex items-center justify-center" style="background:${m.tile}">
        ${courtyardMark({ className: 'w-16 h-16 opacity-30' })}
      </div>
      <h1 class="text-headline-lg mt-6">${m.name[lang]}</h1>
      <p class="text-inkMuted">${m.craft[lang]} · ${m.walk} ${c.minutes}</p>
      <p class="mt-4 text-body-lg">${m.bio[lang]}</p>
      <p class="mt-4 text-saffronInk font-semibold">${c.from} ${rupees(m.from)}</p>
      <button type="button" data-tab="request" class="btn-primary mt-8">${c.postCta}</button>
    </div>
  `;
}

function render() {
  document.documentElement.lang = state.lang;
  const app = document.getElementById('app');
  const screens = {
    home: screenHome,
    explore: screenExplore,
    request: screenRequest,
    orders: screenOrders,
    you: screenYou,
    maker: screenMaker,
  };
  const body = (screens[state.tab] || screenHome)();
  const toastHtml = state.toast
    ? `<div class="toast fixed left-1/2 -translate-x-1/2 bottom-24 bg-emeraldNight text-ivory px-4 py-3 rounded z-20 text-body-sm">${state.toast}</div>`
    : '';
  app.innerHTML = `
    <div class="phone-shell flex flex-col min-h-svh">
      <main class="flex-1 overflow-y-auto pb-2">${body}</main>
      ${tabBar()}
      ${toastHtml}
    </div>
  `;
  paintIcons();
  bind();
}

function bind() {
  document.querySelectorAll('[data-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      state.tab = el.getAttribute('data-tab');
      state.makerId = null;
      render();
    });
  });
  document.querySelectorAll('[data-maker]').forEach((el) => {
    el.addEventListener('click', () => {
      state.makerId = el.getAttribute('data-maker');
      state.tab = 'maker';
      render();
    });
  });
  document.querySelectorAll('[data-cat]').forEach((el) => {
    el.addEventListener('click', () => {
      state.query = el.getAttribute('data-cat');
      state.tab = 'explore';
      render();
    });
  });
  const langBtn = document.getElementById('langToggle');
  if (langBtn) langBtn.addEventListener('click', () => setLang(state.lang === 'en' ? 'hi' : 'en'));
  const homeSearch = document.getElementById('homeSearch');
  if (homeSearch) {
    homeSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        state.query = homeSearch.value;
        state.tab = 'explore';
        render();
      }
    });
  }
  const exploreSearch = document.getElementById('exploreSearch');
  if (exploreSearch) {
    exploreSearch.addEventListener('input', () => {
      state.query = exploreSearch.value;
    });
    exploreSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') render();
    });
  }
  const form = document.getElementById('requestForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const need = String(data.get('need') || '').trim();
      if (!need) return;
      state.orders.unshift({
        id: Date.now(),
        need,
        when: data.get('when'),
        notes: data.get('notes'),
        status: 'Waiting',
      });
      saveOrders();
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.8 }, colors: ['#D9963A', '#0F4D3B', '#FBF6EC'] });
      state.tab = 'orders';
      toast(t().sent);
    });
  }
}

document.documentElement.lang = state.lang;
render();
