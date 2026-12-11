export function courtyardMark({ onEmerald = false, className = '' } = {}) {
  const stroke = onEmerald ? '#FBF6EC' : '#0F4D3B';
  return `
    <svg class="${className}" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M64 90H72Q90 90 90 72V28Q90 10 72 10H28Q10 10 10 28V72Q10 90 28 90H36" fill="none" stroke="${stroke}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="50" cy="46" r="10" fill="#D9963A"/>
    </svg>
  `;
}

export function wordmark({ onEmerald = false } = {}) {
  const name = onEmerald ? 'text-ivory' : 'text-emerald';
  const hi = onEmerald ? 'text-mistOnEmerald' : 'text-inkMuted';
  return `
    <span class="flex items-center gap-3">
      ${courtyardMark({ onEmerald, className: 'w-9 h-9' })}
      <span class="leading-none">
        <span class="block font-wordmark font-bold text-[23px] tracking-tight ${name}">aangan</span>
        <span class="block font-hindi text-[13px] ${hi}">आँगन</span>
      </span>
    </span>
  `;
}
