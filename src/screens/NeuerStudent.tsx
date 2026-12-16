import { useState } from 'react'
import type { Eintrag, Kurs, Student } from '../types'
import { supabase } from '../supabase'
import { abschnittName, aktuellerAbschnitt, heute } from '../util'

interface Props { kurse: Kurs[]; studenten: Student[]; eintraege: Eintrag[]; reload: () => Promise<void>; fertig: () => void }

export default function NeuerStudent({ kurse, studenten, eintraege, reload, fertig }: Props) {
  const [name, setName] = useState('')
  const [kursId, setKursId] = useState('')
  const [ziel, setZiel] = useState('')
  const [kursName, setKursName] = useState('')
  const [anzahl, setAnzahl] = useState('10')
  const [namenText, setNamenText] = useState('')
  const [fehler, setFehler] = useState('')
  const [kursFehler, setKursFehler] = useState('')

  // Gleicher Name = derselbe Student; je Kurs gibt es einen Datensatz
  const gesucht = name.trim().toLowerCase()
  const bisher = studenten.filter((s) => s.name.toLowerCase() === gesucht)
  const belegt = new Set(bisher.map((s) => s.kurs_id))
  const namen = [...new Set(studenten.map((s) => s.name))].sort((a, b) => a.localeCompare(b, 'de'))

  async function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    if (!name.trim()) return setFehler('Name fehlt.')
    if (!kursId) return setFehler('Bitte einen Kurs wählen (unten anlegen).')
    if (belegt.has(kursId)) return setFehler('In diesem Kurs ist der Student schon eingetragen.')
    const { error } = await supabase.from('studenten').insert({
      name: bisher[0]?.name ?? name.trim(), kurs_id: kursId, start_datum: heute(),
      ...(ziel && { ziel_datum: ziel }),
    })
    if (error) return setFehler(error.message)
    await reload()
    fertig()
  }

  async function kursAnlegen(ev: React.FormEvent) {
    ev.preventDefault()
    if (!kursName.trim()) return setKursFehler('Kursname fehlt.')
    const abschnitte = namenText.split('\n').map((z) => z.trim()).filter(Boolean)
    const n = abschnitte.length || Number(anzahl)
    if (!Number.isInteger(n) || n < 1 || n > 30) return setKursFehler('Ein Kurs braucht 1 bis 30 Abschnitte.')
    // neuer Kurs steht auf der Tafel ganz unten
    const reihenfolge = Math.max(0, ...kurse.map((k) => k.reihenfolge ?? 0)) + 1
    const { data, error } = await supabase
      .from('kurse')
      .insert({ name: kursName.trim(), abschnitte_anzahl: n, abschnitte: abschnitte.length ? abschnitte : null, reihenfolge })
      .select().single()
    if (error) return setKursFehler(error.message)
    await reload()
    setKursId(data.id); setKursName(''); setNamenText(''); setKursFehler('')
  }

  return (
    <div className="eingabe">
      <h1>Student anmelden</h1>
      <form onSubmit={speichern} className="form">
        <label>Name (neu oder bisheriger Student)
          <input autoFocus list="namen" autoComplete="off" value={name}
            onChange={(e) => { setName(e.target.value); setKursId(''); setFehler('') }} />
          <datalist id="namen">
            {namen.map((n) => <option key={n} value={n} />)}
          </datalist>
        </label>
        {bisher.length > 0 && (
          <div className="bisher">
            <b>Bisheriger Student, schon eingetragen in:</b>
            <ul>
              {bisher.map((s) => {
                const k = kurse.find((x) => x.id === s.kurs_id)
                const a = aktuellerAbschnitt(s, eintraege)
                const stand = !k || a <= 0 ? 'noch ohne Stand' : a > k.abschnitte_anzahl ? 'fertig' : `Abschnitt ${abschnittName(k, a)}`
                return <li key={s.id}>{k?.name} – {stand}</li>
              })}
            </ul>
            Wähle den weiteren Kurs. Ist es eine andere Person, ergänze den Namen (z. B. Anfangsbuchstabe).
          </div>
        )}
        <label>Kurs
          <select value={kursId} onChange={(e) => setKursId(e.target.value)}>
            <option value="">{kurse.length ? '– Kurs wählen –' : '– noch kein Kurs –'}</option>
            {kurse.filter((k) => !belegt.has(k.id)).map((k) => <option key={k.id} value={k.id}>{k.name} ({k.abschnitte_anzahl} Abschnitte)</option>)}
          </select>
        </label>
        <label>Voraussichtlicher Abschluss (freiwillig)
          <input type="date" value={ziel} onChange={(e) => setZiel(e.target.value)} />
        </label>
        {fehler && <p className="fehler">{fehler}</p>}
        <button type="submit">Speichern</button>
      </form>

      <h2 className="trenner">Kurs anlegen (Kursleiter)</h2>
      <form onSubmit={kursAnlegen} className="form">
        <label>Kursname
          <input value={kursName} onChange={(e) => setKursName(e.target.value)} />
        </label>
        <label>Abschnitte benennen (ein Name je Zeile)
          <textarea rows={8} placeholder={'0\nOO\nI a-c\nII a-c'} value={namenText} onChange={(e) => setNamenText(e.target.value)} />
        </label>
        {namenText.trim() ? (
          <p className="hint">{namenText.split('\n').filter((z) => z.trim()).length} Abschnitte</p>
        ) : (
          <label>Ohne Namen: Anzahl Abschnitte (I, II, III …)
            <input inputMode="numeric" value={anzahl} onChange={(e) => setAnzahl(e.target.value)} />
          </label>
        )}
        {kursFehler && <p className="fehler">{kursFehler}</p>}
        <button type="submit" className="sek">Kurs anlegen</button>
      </form>
    </div>
  )
}
