import { useEffect } from 'react'
import type { Eintrag, Kurs, Student } from '../types'
import StatChart from '../StatChart'
import { abschnittName, neuesterZuerst, proStunde, zahl } from '../util'

interface Props {
  kurse: Kurs[]
  studenten: Student[]
  eintraege: Eintrag[]
  detail: string | null
  setDetail: (id: string | null) => void
}

export default function Statistik({ kurse, studenten, eintraege, detail, setDetail }: Props) {
  const mit = studenten.filter((s) => eintraege.some((e) => e.student_id === s.id))
  const von = (id: string) => eintraege.filter((e) => e.student_id === id)
  const kursName = (s: Student) => kurse.find((k) => k.id === s.kurs_id)?.name ?? ''

  const kursVon = (s: Student) => kurse.find((k) => k.id === s.kurs_id)

  // Große Ansicht: mit ← → durch die Statistiken blättern (Reihenfolge wie die Kacheln)
  const pos = mit.findIndex((s) => s.id === detail)
  useEffect(() => {
    if (pos < 0) return
    const h = (ev: KeyboardEvent) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return
      ev.preventDefault()
      const schritt = ev.key === 'ArrowRight' ? 1 : -1
      setDetail(mit[(pos + schritt + mit.length) % mit.length].id)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  const gewaehlt = detail ? studenten.find((s) => s.id === detail) : null
  if (gewaehlt) {
    const meine = von(gewaehlt.id)
    const letzter = [...meine].sort(neuesterZuerst)[0]
    return (
      <div className="gross-stat">
        <h1>{gewaehlt.name}</h1>
        <p className="sub">{kursName(gewaehlt)}{letzter && ` · Abschnitt ${abschnittName(kursVon(gewaehlt), letzter.abschnitt)}`}</p>
        <div className="chart-gross"><StatChart eintraege={meine} gross /></div>
        <p className="hint">← → blättern ({pos + 1} von {mit.length}) · ESC – zurück zur Übersicht</p>
      </div>
    )
  }

  return (
    <div>
      <h1>Statistiken</h1>
      {!mit.length && <p className="leer">Noch keine Einträge.</p>}
      <div className="kacheln">
        {mit.map((s) => {
          const meine = von(s.id)
          const letzter = [...meine].sort(neuesterZuerst)[0]
          return (
            <button key={s.id} type="button" className="kachel" onClick={() => setDetail(s.id)}>
              <div className="kopf">
                <b>{s.name}</b>
                <span>{kursName(s)} · {abschnittName(kursVon(s), letzter.abschnitt)} · {zahl(proStunde(letzter))} P/h</span>
              </div>
              <div className="chart-klein"><StatChart eintraege={meine} /></div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
