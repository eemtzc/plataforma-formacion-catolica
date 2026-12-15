// Facetas de vidrio con filete dorado. Decorativo: el significado nunca depende de este dibujo.
export function FacetPattern({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <g stroke="#d4b15a" strokeWidth="2.5" strokeLinejoin="round" fill="none">
        <polygon points="0,0 160,0 90,120" fill="rgb(255 255 255 / .14)" />
        <polygon points="160,0 400,0 400,90 90,120" fill="rgb(0 0 0 / .16)" />
        <polygon points="0,0 90,120 0,210" fill="rgb(0 0 0 / .10)" />
        <polygon points="90,120 400,90 300,300 150,300" fill="rgb(255 255 255 / .10)" />
        <polygon points="0,210 90,120 150,300 0,300" fill="rgb(0 0 0 / .20)" />
        <polygon points="400,90 400,300 300,300" fill="rgb(255 255 255 / .18)" />
        <circle cx="210" cy="150" r="46" fill="rgb(255 255 255 / .12)" />
        <circle cx="210" cy="150" r="22" fill="rgb(0 0 0 / .14)" />
      </g>
    </svg>
  )
}
