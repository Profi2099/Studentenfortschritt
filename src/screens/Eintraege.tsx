import { useState } from 'react'
import type { Eintrag, Kurs, Student } from '../types'
import { supabase } from '../supabase'
import { exportEintraege } from '../export'
import { abschnittName, datumLang, neuesterZuerst, proStunde, zahl } from '../util'

type Spalte = 'datum' | 'student' | 'stunden' | 'punkte' | 'pro' | 'abschnitt'
const SPALTEN: [Spalte, string, boolean][] = [
  ['datum', 'Datum', false], ['student', 'Student', false], ['stunden', 'Stunden', true],
  ['punkte', 'Punkte', true], ['pro', 'P/Std', true], ['abschnitt', 'Abschnitt', true],
]

interface Props { kurse: Kurs[]; studenten: Student[]; eintraege: Eintrag[]; reload: () => Promise<void> }

export default function Eintraege({ kurse, studenten, eintraege, reload }: Props) {
  const [edit, setEdit] = useState<string | null>(null)
  const [h, setH] = useState('')
  const [p, setP] = useState('')
  const [a, setA] = useState('')
  const [d, setD] = useState('')
  const [loeschen, setLoeschen] = useState(false)
  const [fehler, setFehler] = useState('')
  // Start wie bisher: neueste oben
  const [sort, setSort] = useState<{ spalte: Spalte; auf: boolean }>({ spalte: 'datum', auf: false })

  const nameVon = (e: Eintrag) => studenten.find((s) => s.id === e.student_id)?.name ?? ''

  function vergleich(a: Eintrag, b: Eintrag): number {
    switch (sort.spalte) {
      case 'datum': return a.datum.localeCompare(b.datum) || a.created_at.localeCompare(b.created_at)
      case 'student': return nameVon(a).localeCompare(nameVon(b), 'de')
      case 'pro': return proStunde(a) - proStunde(b)
      default: return a[sort.spalte] - b[sort.spalte]
    }
  }
  // bei Gleichstand immer neueste oben
  const sortiert = [...eintraege].sort((a, b) => (sort.auf ? 1 : -1) * vergleich(a, b) || neuesterZuerst(a, b))

  // erster Klick: Namen A→Z, sonst größte/neueste oben; zweiter Klick dreht um
  const klick = (spalte: Spalte) =>
    setSort((s) => ({ spalte, auf: s.spalte === spalte ? !s.auf : spalte === 'student' }))

  function start(e: Eintrag) {
    setEdit(e.id); setH(String(e.stunden).replace('.', ',')); setP(String(e.punkte)); setA(String(e.abschnitt)); setD(e.datum); setLoeschen(false); setFehler('')
  }

  async function speichern(e: Eintrag) {
    const k = kurse.find((x) => x.id === studenten.find((s) => s.id === e.student_id)?.kurs_id)
    const hv = Number(h.replace(',', '.')), pv = Number(p), av = Number(a)
    if (!d) return setFehler('Datum fehlt.')
    if (!(hv > 0)) return setFehler('Stunden > 0.')
    if (!Number.isInteger(pv) || pv < 0) return setFehler('Punkte: ganze Zahl ≥ 0.')
    if (!Number.isInteger(av) || av < 1 || av > (k?.abschnitte_anzahl ?? 30)) return setFehler('Abschnitt ungültig.')
    if (d !== e.datum && eintraege.some((x) => x.id !== e.id && x.student_id === e.student_id && x.datum === d))
      return setFehler('Für diesen Tag gibt es schon einen Eintrag.')
    const { error } = await supabase.from('eintraege').update({ datum: d, stunden: hv, punkte: pv, abschnitt: av }).eq('id', e.id)
    if (error) return setFehler(error.message)
    await reload()
    setEdit(null); setFehler('')
  }

  async function entfernen(e: Eintrag) {
    const { error } = await supabase.from('eintraege').delete().eq('id', e.id)
    if (error) return setFehler(error.message)
    await reload()
    setEdit(null); setLoeschen(false); setFehler('')
  }

  return (
    <div>
      <div className="row between">
        <h1>Einträge</h1>
        <button type="button" className="sek" onClick={() => exportEintraege(kurse, studenten, eintraege)}>Excel-Export</button>
      </div>
      {fehler && <p className="fehler">{fehler}</p>}
      <table className="liste">
        <thead>
          <tr>
            {SPALTEN.map(([spalte, titel, rechts]) => (
              <th key={spalte} className={rechts ? 'r' : ''}
                aria-sort={sort.spalte !== spalte ? 'none' : sort.auf ? 'ascending' : 'descending'}>
                <button type="button" className="sortier" onClick={() => klick(spalte)}>
                  {titel} <span>{sort.spalte === spalte ? (sort.auf ? '▲' : '▼') : ''}</span>
                </button>
              </th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {sortiert.map((e) => {
            const s = studenten.find((x) => x.id === e.student_id)
            const k = kurse.find((x) => x.id === s?.kurs_id)
            const ed = edit === e.id
            return (
              <tr key={e.id}>
                <td>{ed
                  ? <input type="date" className="datum" value={d} onChange={(x) => setD(x.target.value)} />
                  : datumLang(e.datum)}</td>
                <td>{s?.name}</td>
                {ed ? (
                  <>
                    <td className="r"><input value={h} onChange={(x) => setH(x.target.value)} /></td>
                    <td className="r"><input value={p} onChange={(x) => setP(x.target.value)} /></td>
                    <td className="r">–</td>
                    <td className="r">
                      <select value={a} onChange={(x) => setA(x.target.value)}>
                        {Array.from({ length: k?.abschnitte_anzahl ?? 0 }, (_, i) => (
                          <option key={i + 1} value={i + 1}>{abschnittName(k, i + 1)}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {loeschen ? (
                        <>
                          <span className="fehler">Eintrag löschen?</span>{' '}
                          <button type="button" className="rot" onClick={() => entfernen(e)}>Ja, löschen</button>{' '}
                          <button type="button" className="sek" onClick={() => setLoeschen(false)}>Nein</button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => speichern(e)}>OK</button>{' '}
                          <button type="button" className="sek" onClick={() => setEdit(null)}>Abbrechen</button>{' '}
                          <button type="button" className="rot" onClick={() => setLoeschen(true)}>Löschen</button>
                        </>
                      )}
                    </td>
                  </>
                ) : (
                  <>
                    <td className="r">{zahl(e.stunden)}</td>
                    <td className="r">{zahl(e.punkte, 0)}</td>
                    <td className="r">{zahl(proStunde(e))}</td>
                    <td className="r">{abschnittName(k, e.abschnitt)}</td>
                    <td><button type="button" className="sek" onClick={() => start(e)}>Ändern</button></td>
                  </>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!eintraege.length && <p className="leer">Noch keine Einträge.</p>}
    </div>
  )
}
