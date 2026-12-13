// Import einer Fortschrittstafel aus einer *.json.local (nicht im Git). Mehrfach ausführbar.
// Aufruf: node supabase/import-tafel.mjs [datei] [erste Reihenfolge-Nummer]
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'

const lies = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8')
const env = Object.fromEntries(lies('../.env.local').split(/\r?\n/).filter((l) => l.includes('='))
  .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const ok = (r) => { if (r.error) throw new Error(r.error.message); return r.data }

const tafel = JSON.parse(lies('./' + (process.argv[2] ?? 'tafel.json.local')))
const start = Number(process.argv[3] ?? 1)
const kurse = ok(await sb.from('kurse').select('*'))
const studenten = ok(await sb.from('studenten').select('*'))

for (const [i, [name, abschnitte, leute]] of tafel.entries()) {
  const felder = { name, abschnitte, abschnitte_anzahl: abschnitte.length, reihenfolge: start + i }
  const alt = kurse.find((k) => k.name === name || (name === 'E-Meter-Kurs' && k.name === 'E-Meter kurs'))
  const kurs = ok(await (alt ? sb.from('kurse').update(felder).eq('id', alt.id) : sb.from('kurse').insert(felder)).select().single())
  for (const [student, datum, stand] of leute) {
    if (studenten.some((s) => s.name === student && s.kurs_id === kurs.id)) continue
    ok(await sb.from('studenten').insert({ name: student, kurs_id: kurs.id, start_datum: datum, start_abschnitt: stand }))
  }
}

// Kontrolle: Datenbank gegen Tafel
const k2 = ok(await sb.from('kurse').select('*'))
const s2 = ok(await sb.from('studenten').select('*'))
let abweichungen = 0
for (const [name, , leute] of tafel) {
  const k = k2.find((x) => x.name === name)
  for (const [student, datum, stand] of leute) {
    const s = s2.find((x) => x.name === student && x.kurs_id === k?.id)
    if (!s || s.start_abschnitt !== stand || s.start_datum !== datum) abweichungen++
  }
}
console.log(`Kurse ${k2.length}, Studenten ${s2.length}, Abweichungen ${abweichungen}`)
