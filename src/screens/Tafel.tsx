import type { Eintrag, Kurs, Student } from '../types'
import { neuesterZuerst, roman } from '../util'

interface Props { kurse: Kurs[]; studenten: Student[]; eintraege: Eintrag[] }

export default function Tafel({ kurse, studenten, eintraege }: Props) {
  const maxA = Math.max(10, ...kurse.map((k) => k.abschnitte_anzahl))
  const spalten = Array.from({ length: maxA }, (_, i) => i + 1)
  const aktuell = (id: string) =>
    [...eintraege.filter((e) => e.student_id === id)].sort(neuesterZuerst)[0]?.abschnitt ?? 0
  const sortiert = [...studenten].sort((a, b) => a.name.localeCompare(b.name, 'de'))

  return (
    <div>
      <h1>Fortschrittstafel</h1>
      <table className="tafel">
        <thead>
          <tr>
            <th className="name" />
            {spalten.map((n) => <th key={n}>{roman(n)}</th>)}
          </tr>
        </thead>
        <tbody>
          {sortiert.map((s) => {
            const k = kurse.find((x) => x.id === s.kurs_id)
            const a = aktuell(s.id)
            return (
              <tr key={s.id}>
                <td className="name"><b>{s.name}</b><small>{k?.name}</small></td>
                {spalten.map((n) => {
                  const ausserhalb = !k || n > k.abschnitte_anzahl
                  const cls = ausserhalb ? 'zu' : n <= a ? 'ok' : 'offen'
                  return <td key={n} className={cls}><div /></td>
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!sortiert.length && <p className="leer">Noch keine Studenten.</p>}
    </div>
  )
}
