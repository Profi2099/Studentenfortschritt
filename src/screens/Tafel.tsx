import { useState } from 'react'
import type { Eintrag, Kurs, Student } from '../types'
import { supabase } from '../supabase'
import StudentBearbeiten from '../StudentBearbeiten'
import KursBearbeiten from '../KursBearbeiten'
import { abschnittName, aktuellerAbschnitt, datumLang } from '../util'

interface Props { kurse: Kurs[]; studenten: Student[]; eintraege: Eintrag[]; reload: () => Promise<void> }

export default function Tafel({ kurse, studenten, eintraege, reload }: Props) {
  const [weg, setWeg] = useState<string | null>(null)
  const [fehler, setFehler] = useState('')
  const [student, setStudent] = useState<Student | null>(null)
  const [kursEdit, setKursEdit] = useState<Kurs | null>(null)
  const kursVon = (s: Student) => kurse.find((k) => k.id === s.kurs_id)

  const anzahl = (id: string) => eintraege.filter((e) => e.student_id === id).length

  // Nur der Student wird aus diesem Kurs gelöscht; Kurs und Abschnitte bleiben
  async function entfernen(id: string) {
    const { error } = await supabase.from('studenten').delete().eq('id', id)
    if (error) return setFehler(error.message)
    await reload()
    setWeg(null); setFehler('')
  }

  // Auch Kurse ohne Studenten bleiben auf der Tafel
  const gruppen = kurse.map((k) => ({
    kurs: k,
    leute: studenten.filter((s) => s.kurs_id === k.id).sort((a, b) => a.name.localeCompare(b.name, 'de')),
  }))

  return (
    <div>
      <h1>Fortschrittstafel</h1>
      {fehler && <p className="fehler">{fehler}</p>}
      {gruppen.map(({ kurs, leute }) => {
        const spalten = Array.from({ length: kurs.abschnitte_anzahl }, (_, i) => i + 1)
        return (
          <section key={kurs.id}>
            <h2>
              {kurs.name}
              <button type="button" className="bearb" onClick={() => setKursEdit(kurs)}>Bearbeiten</button>
            </h2>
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
                      <td className="name">
                        <div className="zeile">
                          <button type="button" className="name-knopf" title="Daten bearbeiten" onClick={() => setStudent(s)}>{s.name}</button>
                          {s.ziel_datum && <span className="ziel" title="Voraussichtlicher Abschluss">{datumLang(s.ziel_datum)}</span>}
                          {weg !== s.id && (
                            <button type="button" className="entf" title="Aus diesem Kurs löschen" onClick={() => setWeg(s.id)}>✕</button>
                          )}
                        </div>
                        {weg === s.id && (
                          <div className="frage">
                            <span className="fehler">Aus diesem Kurs löschen?{anzahl(s.id) > 0 && ` Auch ${anzahl(s.id) === 1 ? '1 Eintrag' : `${anzahl(s.id)} Einträge`}.`}</span>
                            <button type="button" className="rot" onClick={() => entfernen(s.id)}>Ja, löschen</button>
                            <button type="button" className="sek" onClick={() => setWeg(null)}>Nein</button>
                          </div>
                        )}
                      </td>
                      {spalten.map((n) => (
                        <td key={n} className={n < a ? 'ok' : n === a ? 'aktuell' : 'offen'}><div /></td>
                      ))}
                    </tr>
                  )
                })}
                {!leute.length && (
                  <tr><td className="name leer">keine Studenten</td><td colSpan={spalten.length} /></tr>
                )}
              </tbody>
            </table>
          </section>
        )
      })}
      {!gruppen.length && <p className="leer">Noch keine Kurse.</p>}
      {student && kursVon(student) && (
        <StudentBearbeiten student={student} kurs={kursVon(student)!} studenten={studenten} eintraege={eintraege} reload={reload} zu={() => setStudent(null)} />
      )}
      {kursEdit && (
        <KursBearbeiten kurs={kursEdit} studenten={studenten} eintraege={eintraege} reload={reload} zu={() => setKursEdit(null)} />
      )}
    </div>
  )
}
