import { useEffect, type ReactNode } from 'react'

/** Fenster über der Seite; ESC schließt nur das Fenster */
export default function Dialog({ titel, zu, children }: { titel: string; zu: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); zu() }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  })
  return (
    <div className="schleier">
      <div className="dialog" role="dialog" aria-label={titel}>
        <h2>{titel}</h2>
        {children}
      </div>
    </div>
  )
}
