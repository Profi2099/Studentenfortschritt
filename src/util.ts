import type { Eintrag, Kurs, Student } from './types'

export const APP_VERSION = '1.3.0'

const ROMAN: [number, string][] = [
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
]
export function roman(n: number): string {
  let out = ''
  for (const [v, s] of [[30, 'XXX'], [20, 'XX'], ...ROMAN] as [number, string][]) {
    while (n >= v) { out += s; n -= v }
  }
  return out
}

export function heute(): string {
  const d = new Date()
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function datumKurz(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${d}.${m}.`
}
export function datumLang(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}

export function zahl(n: number, dez = 1): string {
  return n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: dez })
}

export function neuesterZuerst(a: Eintrag, b: Eintrag): number {
  return b.datum.localeCompare(a.datum) || b.created_at.localeCompare(a.created_at)
}

export function proStunde(e: Eintrag): number {
  return e.stunden > 0 ? e.punkte / e.stunden : 0
}

/** Y-Achse: ~20 % über dem Höchstwert, ~20 % unter dem Tiefstwert (nie < 0),
 *  gerundet auf 50er- bzw. 100er-Schritte, dazu passende Tick-Werte. */
export function achsenBereich(werte: number[]): { domain: [number, number]; ticks: number[] } {
  if (!werte.length) return { domain: [0, 100], ticks: [0, 50, 100] }
  const lo = Math.max(0, Math.min(...werte) * 0.8)
  const hi = Math.max(...werte) * 1.2
  const schritt = hi - lo > 300 ? 100 : 50
  const min = Math.floor(lo / schritt) * schritt
  const max = Math.max(Math.ceil(hi / schritt) * schritt, min + schritt)
  const ticks: number[] = []
  for (let t = min; t <= max; t += schritt) ticks.push(t)
  return { domain: [min, max], ticks }
}

/** Durchschnittliche Stunden pro Woche über den Zeitraum erster bis letzter Eintrag (mind. 1 Woche) */
export function stundenProWoche(eintraege: Eintrag[]): number {
  if (!eintraege.length) return 0
  const tage = eintraege.map((e) => Date.parse(e.datum + 'T00:00:00Z') / 86400000)
  const spanne = Math.max(...tage) - Math.min(...tage) + 1
  const wochen = Math.max(1, spanne / 7)
  return eintraege.reduce((s, e) => s + e.stunden, 0) / wochen
}

/** Name des Abschnitts n (1-basiert) im Kurs; ohne eigene Namen römisch */
export function abschnittName(kurs: Kurs | undefined, n: number): string {
  if (n <= 0) return '–'
  return kurs?.abschnitte?.[n - 1] ?? roman(n)
}

/** Aktueller Abschnitt: letzter Eintrag, sonst der übernommene Stand (0 = noch keiner) */
export function aktuellerAbschnitt(student: Student, eintraege: Eintrag[]): number {
  const letzter = eintraege.filter((e) => e.student_id === student.id).sort(neuesterZuerst)[0]
  return letzter?.abschnitt ?? student.start_abschnitt ?? 0
}
