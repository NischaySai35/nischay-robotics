// REUSE-CHECKED: wire icon|cable icon -> WirePreview is a big drawing of an order; this is the small sign for the home button and the shop button.

/** Three coloured wires going into a plug. */
export function WireIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g strokeWidth="2.2" strokeLinecap="round">
        <path d="M2 5c5 0 5 3.5 11 3.5" stroke="#e5484d" />
        <path d="M2 12h11" stroke="#e0a400" />
        <path d="M2 19c5 0 5-3.5 11-3.5" stroke="#2f8fe0" />
      </g>
      <rect x="13" y="5" width="8.5" height="14" rx="2" fill="currentColor" />
    </svg>
  )
}
