// Pequeño rosetón decorativo para la marca (SVG estático).
export function RosetteMark({ className = 'h-9 w-9' }: { className?: string }) {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45)
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="none" stroke="#b89b5e" strokeWidth="1.5" />
      {petals.map((a) => (
        <path key={a} d="M24 24 L24 4 A20 20 0 0 1 38.1 9.9 Z" transform={`rotate(${a} 24 24)`} fill={a % 90 === 0 ? '#69448e' : '#1f4a7a'} stroke="#b89b5e" strokeWidth="1" />
      ))}
      <circle cx="24" cy="24" r="5" fill="#d4b15a" stroke="#0b1a2f" strokeWidth="1" />
    </svg>
  )
}
