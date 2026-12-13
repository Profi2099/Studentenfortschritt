import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { supabase } from './supabase'
import type { Eintrag, Kurs, Screen, Student } from './types'
import { APP_VERSION } from './util'
import Eingabe from './screens/Eingabe'
import Statistik from './screens/Statistik'
import Tafel from './screens/Tafel'
import NeuerStudent from './screens/NeuerStudent'
import Eintraege from './screens/Eintraege'
import Passwort from './Passwort'

const TASTEN: Record<string, Screen> = { F5: 'statistik', F6: 'tafel', F7: 'neu', F8: 'liste' }

export default function App() {
  const [frei, setFrei] = useState(sessionStorage.getItem('sf_ok') === '1')
  return (
    <>
      {frei ? <Haupt /> : <Passwort ok={() => setFrei(true)} />}
      {/* Versionsnummer ist auf jedem Bildschirm sichtbar */}
      <span className="ver">v{APP_VERSION}</span>
    </>
  )
}

function Haupt() {
  const [screen, setScreen] = useState<Screen>('eingabe')
  const [kurse, setKurse] = useState<Kurs[]>([])
  const [studenten, setStudenten] = useState<Student[]>([])
  const [eintraege, setEintraege] = useState<Eintrag[]>([])
  const [detail, setDetail] = useState<string | null>(null)
  const [fehler, setFehler] = useState('')
  const [laden, setLaden] = useState(true)

  const reload = useCallback(async () => {
    const [k, s, e] = await Promise.all([
      supabase.from('kurse').select('*').order('name'),
      supabase.from('studenten').select('*').order('name'),
      supabase.from('eintraege').select('*'),
    ])
    const err = k.error ?? s.error ?? e.error
    if (err) { setFehler(err.message); setLaden(false); return }
    setFehler('')
    setKurse((k.data as Kurs[]).sort((a, b) => (a.reihenfolge ?? 100) - (b.reihenfolge ?? 100)))
    setStudenten(s.data as Student[])
    setEintraege((e.data as Eintrag[]).map((x) => ({ ...x, stunden: Number(x.stunden) })))
    setLaden(false)
  }, [])

  useEffect(() => { void reload() }, [reload])

  // Daten aktuell halten, wenn der Tab wieder in den Vordergrund kommt
  useEffect(() => {
    const h = () => { if (document.visibilityState === 'visible') void reload() }
    document.addEventListener('visibilitychange', h)
    return () => document.removeEventListener('visibilitychange', h)
  }, [reload])

  useEffect(() => {
    const h = (ev: KeyboardEvent) => {
      const ziel = TASTEN[ev.key]
      if (ziel) {
        ev.preventDefault() // F5 soll nicht neu laden
        setDetail(null)
        setScreen(ziel)
      } else if (ev.key === 'Escape') {
        if (screen === 'statistik' && detail) setDetail(null)
        else setScreen('eingabe')
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [screen, detail])

  const nav: [string, Screen, string][] = [
    ['ESC', 'eingabe', 'Eingabe'], ['F5', 'statistik', 'Statistiken'], ['F6', 'tafel', 'Fortschritt'],
    ['F7', 'neu', 'Neuer Student'], ['F8', 'liste', 'Einträge'],
  ]

  return (
    <div className="app">
      <nav>
        {nav.map(([t, s, l]) => (
          <button key={s} type="button" className={screen === s ? 'aktiv' : ''} onClick={() => { setDetail(null); setScreen(s) }}>
            <kbd>{t}</kbd> {l}
          </button>
        ))}
      </nav>
      <main>
        {fehler && <p className="fehler">Datenbankfehler: {fehler}<br />Wurde supabase/schema.sql ausgeführt?</p>}
        {laden ? <p>Lade …</p> : (
          <>
            {screen === 'eingabe' && <Eingabe kurse={kurse} studenten={studenten} eintraege={eintraege} reload={reload} />}
            {screen === 'statistik' && <Statistik kurse={kurse} studenten={studenten} eintraege={eintraege} detail={detail} setDetail={setDetail} />}
            {screen === 'tafel' && <Tafel kurse={kurse} studenten={studenten} eintraege={eintraege} reload={reload} />}
            {screen === 'neu' && <NeuerStudent kurse={kurse} studenten={studenten} eintraege={eintraege} reload={reload} fertig={() => setScreen('eingabe')} />}
            {screen === 'liste' && <Eintraege kurse={kurse} studenten={studenten} eintraege={eintraege} reload={reload} />}
          </>
        )}
      </main>
    </div>
  )
}
