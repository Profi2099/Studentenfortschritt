import { useEffect, useMemo, useRef, useState } from 'react'
import type { Eintrag, Kurs, Student } from '../types'
import { supabase } from '../supabase'
import StatChart from '../StatChart'
import { abschnittName, aktuellerAbschnitt, heute, neuesterZuerst, proStunde, stundenProWoche, zahl } from '../util'

interface Props {
  kurse: Kurs[]
  studenten: Student[]
  eintraege: Eintrag[]
  reload: () => Promise<void>
}

export default function Eingabe({ kurse, studenten, eintraege, reload }: Props) {
  const [suche, setSuche] = useState('')
  const [student, setStudent] = useState<Student | null>(null)
  const [stunden, setStunden] = useState('')
  const [punkte, setPunkte] = useState('')
  const [abschnitt, setAbschnitt] = useState('')
  const [fehler, setFehler] = useState('')
  const [fertig, setFertig] = useState(false)
  const [busy, setBusy] = useState(false)
  const sucheRef = useRef<HTMLInputElement>(null)
  const stundenRef = useRef<HTMLInputElement>(null)

  const treffer = useMemo(() => {
    const q = suche.trim().toLowerCase()
    if (!q) return []
    return studenten.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 8)
  }, [suche, studenten])

  const meine = useMemo(
    () => (student ? eintraege.filter((e) => e.student_id === student.id) : []),
    [student, eintraege],
  )
  const kurs = kurse.find((k) => k.id === student?.kurs_id)
  const heuteSchon = meine.some((e) => e.datum === heute())

  // ESC (Formular oder Statistik-Anzeige) → zurück zur Namenssuche
  useEffect(() => {
    if (!fertig && !student) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        neu()
      }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  })

  useEffect(() => { sucheRef.current?.focus() }, [fertig])

  function neu() {
    setStudent(null); setSuche(''); setStunden(''); setPunkte(''); setAbschnitt('')
    setFehler(''); setFertig(false)
  }

  function waehle(s: Student) {
    setStudent(s)
    setAbschnitt(String(aktuellerAbschnitt(s, eintraege) || 1))
    setTimeout(() => stundenRef.current?.focus(), 0)
  }

  async function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    if (!student || !kurs || heuteSchon) return
    const h = Number(stunden.replace(',', '.'))
    const p = Number(punkte)
    const a = Number(abschnitt)
    if (!(h > 0)) return setFehler('Stunden müssen größer als 0 sein.')
    if (!Number.isInteger(p) || p < 0) return setFehler('Punkte: ganze Zahl, nicht negativ.')
    if (!Number.isInteger(a) || a < 1 || a > kurs.abschnitte_anzahl)
      return setFehler(`Abschnitt: 1 bis ${kurs.abschnitte_anzahl}.`)
    setBusy(true)
    const { error } = await supabase.from('eintraege').insert({
      student_id: student.id, datum: heute(), stunden: h, punkte: p, abschnitt: a,
    })
    setBusy(false)
    if (error) {
      if (error.code === '23503') {
        // Student wurde inzwischen gelöscht: Daten neu laden, zurück zur Suche
        await reload()
        neu()
        return setFehler('Dieser Student existiert nicht mehr. Daten wurden neu geladen.')
      }
      return setFehler('Speichern fehlgeschlagen: ' + error.message)
    }
    await reload()
    setFehler('')
    setFertig(true)
  }

  if (fertig && student) {
    const letzter = [...meine].sort(neuesterZuerst)[0]
    const summe = meine.reduce((s, e) => s + e.punkte, 0)
    return (
      <div className="gross-stat">
        <h1>{student.name}</h1>
        <p className="sub">{kurs?.name}</p>
        <div className="kpis">
          <div><span>Abschnitt</span><b>{abschnittName(kurs, letzter.abschnitt)}</b></div>
          <div><span>Punkte heute</span><b>{zahl(letzter.punkte, 0)}</b></div>
          <div><span>Punkte / Stunde</span><b>{zahl(proStunde(letzter))}</b></div>
          <div><span>Gesamt</span><b>{zahl(summe, 0)}</b></div>
          <div><span>Ø Stunden / Woche</span><b>{zahl(stundenProWoche(meine))}</b></div>
        </div>
        <div className="chart-gross"><StatChart eintraege={meine} gross /></div>
        <p className="hint">ESC – neue Eingabe</p>
      </div>
    )
  }

  return (
    <div className="eingabe">
      <h1>Fortschritt eintragen</h1>
      {!student && fehler && <p className="fehler">{fehler}</p>}
      {!student ? (
        <>
          <input
            ref={sucheRef}
            className="gross-input"
            placeholder="Deinen Namen suchen …"
            value={suche}
            onChange={(e) => setSuche(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && treffer.length === 1) waehle(treffer[0]) }}
          />
          <ul className="treffer">
            {treffer.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => waehle(s)}>
                  {s.name} <small>{kurse.find((k) => k.id === s.kurs_id)?.name}</small>
                </button>
              </li>
            ))}
            {suche.trim() && !treffer.length && <li className="leer">Nicht gefunden – F7 für neuen Studenten</li>}
          </ul>
          {!studenten.length && <p className="leer">Noch keine Studenten – F7 drücken.</p>}
        </>
      ) : (
        <form onSubmit={speichern} className="form">
          <h2>{student.name} <small>{kurs?.name}</small></h2>
          <label>Stunden auf Kurs
            <input ref={stundenRef} inputMode="decimal" value={stunden} onChange={(e) => setStunden(e.target.value)} />
          </label>
          <label>Studentenpunkte
            <input inputMode="numeric" value={punkte} onChange={(e) => setPunkte(e.target.value)} />
          </label>
          <label>Abschnitt
            <select value={abschnitt} onChange={(e) => setAbschnitt(e.target.value)}>
              {Array.from({ length: kurs?.abschnitte_anzahl ?? 0 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{abschnittName(kurs, i + 1)}</option>
              ))}
            </select>
          </label>
          {fehler && <p className="fehler">{fehler}</p>}
          {heuteSchon && (
            <p className="fehler">Für heute ist in diesem Kurs schon eingetragen. Korrigieren unter F8.</p>
          )}
          <div className="row">
            <button type="submit" disabled={busy || heuteSchon}>Speichern</button>
            <span className="hint">ESC – abbrechen</span>
          </div>
        </form>
      )}
    </div>
  )
}
