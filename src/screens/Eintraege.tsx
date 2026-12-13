import { useState } from 'react'
import type { Eintrag, Kurs, Student } from '../types'
import { supabase } from '../supabase'
import { exportEintraege } from '../export'
import { abschnittName, datumLang, neuesterZuerst, proStunde, zahl } from '../util'

interface Props { kurse: Kurs[]; studenten: Student[]; eintraege: Eintrag[]; reload: () => Promise<void> }

export default function Eintraege({ kurse, studenten, eintraege, reload }: Props) {
  const [edit, setEdit] = useState<string | null>(null)
  const [h, setH] = useState('')
  const [p, setP] = useState('')
  const [a, setA] = useState('')
  const [fehler, setFehler] = useState('')

  function start(e: Eintrag) {
    setEdit(e.id); setH(String(e.stunden).replace('.', ',')); setP(String(e.punkte)); setA(String(e.abschnitt)); setFehler('')
  }

  async function speichern(e: Eintrag) {
    const k = kurse.find((x) => x.id === studenten.find((s) => s.id === e.student_id)?.kurs_id)
    const hv = Number(h.replace(',', '.')), pv = Number(p), av = Number(a)
    if (!(hv > 0)) return setFehler('Stunden > 0.')
    if (!Number.isInteger(pv) || pv < 0) return setFehler('Punkte: ganze Zahl ≥ 0.')
    if (!Number.isInteger(av) || av < 1 || av > (k?.abschnitte_anzahl ?? 30)) return setFehler('Abschnitt ungültig.')
    const { error } = await supabase.from('eintraege').update({ stunden: hv, punkte: pv, abschnitt: av }).eq('id', e.id)
    if (error) return setFehler(error.message)
    await reload()
    setEdit(null); setFehler('')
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
            <th>Datum</th><th>Student</th>
            <th className="r">Stunden</th><th className="r">Punkte</th><th className="r">P/Std</th><th className="r">Abschnitt</th><th />
          </tr>
        </thead>
        <tbody>
          {[...eintraege].sort(neuesterZuerst).map((e) => {
            const s = studenten.find((x) => x.id === e.student_id)
            const k = kurse.find((x) => x.id === s?.kurs_id)
            const ed = edit === e.id
            return (
              <tr key={e.id}>
                <td>{datumLang(e.datum)}</td>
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
                    <td><button type="button" onClick={() => speichern(e)}>OK</button>{' '}
                      <button type="button" className="sek" onClick={() => setEdit(null)}>×</button></td>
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
