export interface Kurs {
  id: string
  name: string
  abschnitte_anzahl: number
  abschnitte?: string[] | null
  reihenfolge?: number
  created_at: string
}
export interface Student {
  id: string
  name: string
  kurs_id: string
  start_datum?: string | null
  start_abschnitt?: number
  ziel_datum?: string | null
  created_at: string
}
export interface Eintrag {
  id: string
  student_id: string
  datum: string
  stunden: number
  punkte: number
  abschnitt: number
  created_at: string
}
export type Screen = 'eingabe' | 'statistik' | 'tafel' | 'neu' | 'liste'
