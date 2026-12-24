const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const SearchIcon = () => (
  <svg {...base} width={18} height={18} aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const CameraIcon = () => (
  <svg {...base} aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
export const ListIcon = () => (
  <svg {...base} aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r=".6" /><circle cx="4" cy="12" r=".6" /><circle cx="4" cy="18" r=".6" /></svg>
);
export const PlusIcon = () => (
  <svg {...base} aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
);
export const SlidersIcon = () => (
  <svg {...base} aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
);
export const BackIcon = () => (
  <svg {...base} aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
);
export const CloseIcon = () => (
  <svg {...base} aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
);
