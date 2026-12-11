import './styles.css';
import { createIcons, icons } from 'lucide';
import { opsOrders, opsQueue, makers } from './data.js';
import { wordmark } from './mark.js';

function badge(status) {
  if (status === 'New') return 'status-new';
  if (status === 'Waiting') return 'status-wait';
  return 'status-ok';
}

function render() {
  document.getElementById('app').innerHTML = `
    <div class="min-h-screen bg-ivory text-ink">
      <div class="max-w-ops mx-auto min-h-screen grid grid-cols-[240px_1fr]">
        <aside class="bg-emerald text-ivory px-6 py-8 flex flex-col">
          ${wordmark({ onEmerald: true })}
          <p class="label-line on-emerald mt-10">RWA desk</p>
          <nav class="mt-6 space-y-4 text-[15px] font-medium">
            <a class="block text-ivory" href="#queue">Verification</a>
            <a class="block text-mistOnEmerald hover:text-ivory" href="#orders">Live orders</a>
            <a class="block text-mistOnEmerald hover:text-ivory" href="#makers">Makers</a>
            <a class="block text-mistOnEmerald hover:text-ivory" href="/">Mobile app</a>
          </nav>
          <p class="mt-auto text-mistOnEmerald text-sm">Green Courtyard · Indirapuram</p>
        </aside>
        <main class="px-10 py-10">
          <header class="flex items-end justify-between gap-6">
            <div>
              <p class="label-line">Operations</p>
              <h1 class="text-headline-lg mt-3">Society desk</h1>
            </div>
            <p class="text-inkMuted text-body-sm">1440 console · verified home-makers only</p>
          </header>

          <section id="queue" class="mt-12">
            <h2 class="text-headline-sm">Verification queue</h2>
            <div class="mt-4 bg-panel rounded-card overflow-hidden">
              <table class="w-full text-left">
                <thead>
                  <tr class="text-label-md uppercase text-inkMuted border-b border-line">
                    <th class="px-5 py-3 font-semibold">Maker</th>
                    <th class="px-5 py-3 font-semibold">Craft</th>
                    <th class="px-5 py-3 font-semibold">Tower</th>
                    <th class="px-5 py-3 font-semibold">Status</th>
                    <th class="px-5 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  ${opsQueue.map((row) => `
                    <tr class="border-b border-line last:border-0">
                      <td class="px-5 py-4 font-medium">${row.name}</td>
                      <td class="px-5 py-4 text-inkMuted">${row.craft}</td>
                      <td class="px-5 py-4">${row.tower}</td>
                      <td class="px-5 py-4"><span class="${badge(row.status)} text-[11px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full">${row.status}</span></td>
                      <td class="px-5 py-4 text-right"><button type="button" class="link-arrow text-emerald text-sm">Verify</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <section id="orders" class="mt-12">
            <h2 class="text-headline-sm">Live orders</h2>
            <div class="mt-4 bg-panel rounded-card overflow-hidden">
              <table class="w-full text-left">
                <thead>
                  <tr class="text-label-md uppercase text-inkMuted border-b border-line">
                    <th class="px-5 py-3 font-semibold">ID</th>
                    <th class="px-5 py-3 font-semibold">Buyer</th>
                    <th class="px-5 py-3 font-semibold">Maker</th>
                    <th class="px-5 py-3 font-semibold">Item</th>
                    <th class="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${opsOrders.map((row) => `
                    <tr class="border-b border-line last:border-0">
                      <td class="px-5 py-4 font-mono text-sm">${row.id}</td>
                      <td class="px-5 py-4">${row.buyer}</td>
                      <td class="px-5 py-4">${row.maker}</td>
                      <td class="px-5 py-4 text-inkMuted">${row.item}</td>
                      <td class="px-5 py-4"><span class="${badge(row.status)} text-[11px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full">${row.status}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <section id="makers" class="mt-12 pb-16">
            <h2 class="text-headline-sm">Makers on the courtyard</h2>
            <ul class="mt-4 divide-y divide-line">
              ${makers.map((m) => `
                <li class="py-4 flex justify-between gap-4">
                  <div>
                    <p class="font-display text-headline-sm">${m.name.en}</p>
                    <p class="text-inkMuted text-body-sm">${m.craft.en}</p>
                  </div>
                  <span class="status-ok text-[11px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full h-fit">Verified</span>
                </li>
              `).join('')}
            </ul>
          </section>
        </main>
      </div>
    </div>
  `;
  createIcons({ icons });
}

render();
