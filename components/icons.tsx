// Biểu tượng SVG nét 2px, không dùng emoji.
type P = { size?: number; color?: string }
const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  'aria-hidden': true,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
})

export const Back = ({ size = 18 }: P) => (
  <svg {...base(size)} stroke="currentColor" strokeWidth={2.2}><path d="M15 5l-7 7 7 7" /></svg>
)
export const Check = ({ size = 20, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2.2}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)
export const Close = ({ size = 18 }: P) => (
  <svg {...base(size)} stroke="currentColor" strokeWidth={2.2}><path d="M6 6l12 12M18 6L6 18" /></svg>
)
export const StarLine = ({ size = 20, color = '#C8372D' }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2}>
    <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" />
  </svg>
)
export const CardIcon = ({ size = 20, color = '#C8372D' }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M7 10h10M7 14h6" />
  </svg>
)
export const Alert = ({ size = 18, color = '#C8372D' }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2} style={{ flex: 'none', marginTop: 1 }}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v5M12 16.5v.5" />
  </svg>
)
export const StarFill = ({ className, size = 40 }: { className?: string; size?: number }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="#F2B84B" aria-hidden>
    <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
  </svg>
)
export const Google = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden stroke="currentColor" strokeWidth={2} strokeLinecap="round">
    <path d="M20.5 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h4.8a4.2 4.2 0 0 1-1.8 2.7" />
    <path d="M15 16.6A7.9 7.9 0 1 1 17.4 6.4" />
  </svg>
)
