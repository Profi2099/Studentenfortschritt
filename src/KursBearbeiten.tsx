import { useState } from 'react'
import Dialog from './Dialog'
import { supabase } from './supabase'
import type { Eintrag, Kurs, Student } from './types'
import { abschnittName } from './util'

interface Props {
  kurs: Kurs
  studenten: Student[]
  eintraege: Eintrag[]
  reload: () => Promise<void>
  zu: () => void
}

export default function KursBearbeiten({ kurs, studenten, eintraege, reload, zu }: Props) {
  const [name, setName] = useState(kurs.name)
  const [text, setText] = useState(
    Array.from({ length: kurs.abschnitte_anzahl }, (_, i) => abschnittName(kurs, i + 1)).join('\n'),
  )
  const [fehler, setFehler] = useState('')
  const abschnitte = text.split('\n').map((z) => z.trim()).filter(Boolean)

  async function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    if (!name.trim()) return setFehler('Kursname fehlt.')
    const n = abschnitte.length
    if (n < 1 || n > 30) return setFehler('Ein Kurs braucht 1 bis 30 Abschnitte.')
    // Nicht unter den Stand kürzen, den schon jemand erreicht hat
    const leute = studenten.filter((s) => s.kurs_id === kurs.id)
    const belegt = Math.max(0,
      ...leute.map((s) => Math.min(s.start_abschnitt ?? 0, kurs.abschnitte_anzahl)),
      ...eintraege.filter((e) => leute.some((s) => s.id === e.student_id)).map((e) => e.abschnitt))
    if (n < belegt) return setFehler(`Mindestens ${belegt} Abschnitte: so weit ist schon jemand.`)
    const { error } = await supabase.from('kurse')
      .update({ name: name.trim(), abschnitte, abschnitte_anzahl: n }).eq('id', kurs.id)
    if (error) return setFehler(error.message)
    await reload()
    zu()
  }

  return (
    <Dialog titel="Kurs bearbeiten" zu={zu}>
      <form onSubmit={speichern} className="form">
        <label>Kursname
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>Abschnitte (ein Name je Zeile) · {abschnitte.length}
          <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} />
          <small>Der Stand zählt nach der Position. Neue Abschnitte am besten unten anfügen.</small>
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
