import { useState } from 'react'
import Dialog from './Dialog'
import { supabase } from './supabase'
import type { Eintrag, Kurs, Student } from './types'
import { abschnittName, neuesterZuerst } from './util'

interface Props {
  student: Student
  kurs: Kurs
  studenten: Student[]
  eintraege: Eintrag[]
  reload: () => Promise<void>
  zu: () => void
}

export default function StudentBearbeiten({ student, kurs, studenten, eintraege, reload, zu }: Props) {
  // Gibt es Einträge, kommt der Stand aus dem neuesten Eintrag, sonst aus dem Studenten
  const letzter: Eintrag | undefined = eintraege.filter((e) => e.student_id === student.id).sort(neuesterZuerst)[0]
  const andere = studenten.filter((s) => s.id !== student.id && s.name === student.name)

  const [name, setName] = useState(student.name)
  const [alle, setAlle] = useState(false)
  const [start, setStart] = useState(student.start_datum ?? '')
  const [ziel, setZiel] = useState(student.ziel_datum ?? '')
  const [stand, setStand] = useState(String(letzter?.abschnitt ?? student.start_abschnitt ?? 0))
  const [fehler, setFehler] = useState('')

  async function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    const neu = name.trim()
    if (!neu) return setFehler('Name fehlt.')
    if (studenten.some((s) => s.id !== student.id && s.kurs_id === kurs.id && s.name.toLowerCase() === neu.toLowerCase()))
      return setFehler('Diesen Namen gibt es in diesem Kurs schon.')

    const felder = {
      name: neu,
      start_datum: start || null,
      ziel_datum: ziel || null,
      ...(!letzter && { start_abschnitt: Number(stand) }),
    }
    let r = await supabase.from('studenten').update(felder).eq('id', student.id)
    if (!r.error && alle && andere.length)
      r = await supabase.from('studenten').update({ name: neu }).in('id', andere.map((s) => s.id))
    if (!r.error && letzter && Number(stand) !== letzter.abschnitt)
      r = await supabase.from('eintraege').update({ abschnitt: Number(stand) }).eq('id', letzter.id)
    if (r.error) return setFehler(r.error.message)
    await reload()
    zu()
  }

  const n = kurs.abschnitte_anzahl
  return (
    <Dialog titel={`Student bearbeiten · ${kurs.name}`} zu={zu}>
      <form onSubmit={speichern} className="form">
        <label>Name
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {andere.length > 0 && (
          <label className="haken">
            <input type="checkbox" checked={alle} onChange={(e) => setAlle(e.target.checked)} />
            Auch in {andere.length === 1 ? 'dem anderen Kurs' : `den ${andere.length} anderen Kursen`} umbenennen
          </label>
        )}
        <label>Start
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>Voraussichtlicher Abschluss
          <input type="date" value={ziel} onChange={(e) => setZiel(e.target.value)} />
        </label>
        <label>Aktueller Abschnitt
          <select value={stand} onChange={(e) => setStand(e.target.value)}>
            {!letzter && <option value="0">– noch keiner –</option>}
            {Array.from({ length: n }, (_, i) => <option key={i + 1} value={i + 1}>{abschnittName(kurs, i + 1)}</option>)}
            {!letzter && <option value={n + 1}>alle fertig</option>}
          </select>
          {letzter && <small>Ändert den neuesten Eintrag.</small>}
        </label>
        {fehler && <p className="fehler">{fehler}</p>}
        <div className="row">
          <button type="submit">Speichern</button>
          <button type="button" className="sek" onClick={zu}>Abbrechen</button>
        </div>
      </form>
    </Dialog>
  )
}
