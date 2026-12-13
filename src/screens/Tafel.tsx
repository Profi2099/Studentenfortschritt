import type { Eintrag, Kurs, Student } from '../types'
import { abschnittName, aktuellerAbschnitt } from '../util'

interface Props { kurse: Kurs[]; studenten: Student[]; eintraege: Eintrag[] }

export default function Tafel({ kurse, studenten, eintraege }: Props) {
  const gruppen = kurse
    .map((k) => ({
      kurs: k,
      leute: studenten.filter((s) => s.kurs_id === k.id).sort((a, b) => a.name.localeCompare(b.name, 'de')),
    }))
    .filter((g) => g.leute.length)

  return (
    <div>
      <h1>Fortschrittstafel</h1>
      {gruppen.map(({ kurs, leute }) => {
        const spalten = Array.from({ length: kurs.abschnitte_anzahl }, (_, i) => i + 1)
        return (
          <section key={kurs.id}>
            <h2>{kurs.name}</h2>
            <table className="tafel">
              <thead>
                <tr>
                  <th className="name" />
                  {spalten.map((n) => <th key={n}>{abschnittName(kurs, n)}</th>)}
                </tr>
              </thead>
              <tbody>
                {leute.map((s) => {
                  const a = aktuellerAbschnitt(s, eintraege)
                  return (
                    <tr key={s.id}>
                      <td className="name"><b>{s.name}</b></td>
                      {spalten.map((n) => (
                        <td key={n} className={n < a ? 'ok' : n === a ? 'aktuell' : 'offen'}><div /></td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
        )
      })}
      {!gruppen.length && <p className="leer">Noch keine Studenten.</p>}
    </div>
  )
}
