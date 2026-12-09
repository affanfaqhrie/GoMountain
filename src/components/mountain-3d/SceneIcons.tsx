// Ikon garis 20px untuk kontrol scene — gaya sama dengan icons.jsx proyek (stroke 2, sudut membulat).
const BASE = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
};

export const IconFullscreen = (p: { size?: number }) => (
  <svg {...BASE} width={p.size ?? 18} height={p.size ?? 18}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3" />
    <path d="M16 3h3a2 2 0 0 1 2 2v3" />
    <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
    <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
  </svg>
);

export const IconPlus = (p: { size?: number }) => (
  <svg {...BASE} width={p.size ?? 18} height={p.size ?? 18}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

export const IconMinus = (p: { size?: number }) => (
  <svg {...BASE} width={p.size ?? 18} height={p.size ?? 18}>
    <path d="M5 12h14" />
  </svg>
);

export const IconRotate = (p: { size?: number }) => (
  <svg {...BASE} width={p.size ?? 18} height={p.size ?? 18}>
    <path d="M21 12a9 9 0 1 1-9-9c2.5 0 4.9 1 6.7 2.7L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

export const IconHome = (p: { size?: number }) => (
  <svg {...BASE} width={p.size ?? 18} height={p.size ?? 18}>
    <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
);

export const IconClose = (p: { size?: number }) => (
  <svg {...BASE} width={p.size ?? 18} height={p.size ?? 18}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);
