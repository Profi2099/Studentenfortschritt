import { useState } from 'react'
import type { Kurs } from '../types'
import { supabase } from '../supabase'

interface Props { kurse: Kurs[]; reload: () => Promise<void>; fertig: () => void }

export default function NeuerStudent({ kurse, reload, fertig }: Props) {
  const [name, setName] = useState('')
  const [kursId, setKursId] = useState(kurse[0]?.id ?? '')
  const [kursName, setKursName] = useState('')
  const [anzahl, setAnzahl] = useState('10')
  const [fehler, setFehler] = useState('')

  async function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    if (!name.trim()) return setFehler('Name fehlt.')
    if (!kursId) return setFehler('Bitte einen Kurs wählen (unten anlegen).')
    const { error } = await supabase.from('studenten').insert({ name: name.trim(), kurs_id: kursId })
    if (error) return setFehler(error.message)
    await reload()
    fertig()
  }

  async function kursAnlegen(ev: React.FormEvent) {
    ev.preventDefault()
    const n = Number(anzahl)
    if (!kursName.trim() || !Number.isInteger(n) || n < 1 || n > 30)
      return setFehler('Kurs: Name und Abschnitte (1–30) angeben.')
    const { data, error } = await supabase
      .from('kurse').insert({ name: kursName.trim(), abschnitte_anzahl: n }).select().single()
    if (error) return setFehler(error.message)
    await reload()
    setKursId(data.id); setKursName(''); setFehler('')
  }

  return (
    <div className="eingabe">
      <h1>Neuer Student</h1>
      <form onSubmit={speichern} className="form">
        <label>Name
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>Kurs
          <select value={kursId} onChange={(e) => setKursId(e.target.value)}>
            {!kurse.length && <option value="">– noch kein Kurs –</option>}
            {kurse.map((k) => <option key={k.id} value={k.id}>{k.name} ({k.abschnitte_anzahl} Abschnitte)</option>)}
          </select>
        </label>
        {fehler && <p className="fehler">{fehler}</p>}
        <button type="submit">Speichern</button>
      </form>

      <h2 className="trenner">Kurs anlegen (Kursleiter)</h2>
      <form onSubmit={kursAnlegen} className="form">
        <label>Kursname
          <input value={kursName} onChange={(e) => setKursName(e.target.value)} />
        </label>
        <label>Anzahl Abschnitte
          <input inputMode="numeric" value={anzahl} onChange={(e) => setAnzahl(e.target.value)} />
        </label>
        <button type="submit" className="sek">Kurs anlegen</button>
      </form>
    </div>
  )
}
