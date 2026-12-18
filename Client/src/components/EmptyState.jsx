const ICONS = {
  gift: (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="6" y="20" width="36" height="22" rx="4" fill="currentColor" opacity="0.9" />
      <rect x="6" y="14" width="36" height="9" rx="3" fill="currentColor" opacity="0.65" />
      <rect x="21" y="14" width="6" height="28" fill="currentColor" opacity="0.8" />
      <path d="M24 14c-5-7-12-4-12-4s2 7 7 7h5zm0 0c5-7 12-4 12-4s-2 7-7 7h-5z" fill="currentColor" />
    </svg>
  ),
  snow: (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M24 8v32M10 17l28 14M10 31l28-14" />
      </g>
      <circle cx="24" cy="24" r="4" fill="currentColor" />
    </svg>
  ),
  users: (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="17" cy="17" r="8" fill="currentColor" opacity="0.9" />
      <path d="M4 40c1-9 7-13 13-13s12 4 13 13" fill="currentColor" opacity="0.9" />
      <circle cx="33" cy="19" r="6" fill="currentColor" opacity="0.6" />
      <path d="M33 28c6 0 10 3 11 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
    </svg>
  ),
  lock: (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="10" y="20" width="28" height="20" rx="4" fill="currentColor" />
      <path d="M16 20v-6a8 8 0 0 1 16 0v6" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="30" r="3" fill="#f7ecd7" />
    </svg>
  ),
};

export default function EmptyState({ icon = 'gift', title, children }) {
  return (
    <div className="empty">
      {ICONS[icon] || ICONS.gift}
      {title ? <span className="empty-title">{title}</span> : null}
      <span>{children}</span>
    </div>
  );
}
