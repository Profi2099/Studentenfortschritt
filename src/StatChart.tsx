import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { Eintrag } from './types'
import { achsenBereich, datumKurz, neuesterZuerst, proStunde, zahl } from './util'

export function letzte12(eintraege: Eintrag[]): Eintrag[] {
  return [...eintraege].sort(neuesterZuerst).slice(0, 12).reverse()
}

interface TipProps {
  active?: boolean
  payload?: { payload: { label: string; punkte: number; pph: number; stunden: number } }[]
}

function InfoBox({ active, payload }: TipProps) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div style={{ background: '#fff', border: '1px solid #c5cde0', borderRadius: 6, padding: '8px 12px', fontSize: 14, lineHeight: 1.5 }}>
      <b>{d.label}</b>
      <div style={{ color: '#1e3a8a' }}>Punkte: {zahl(d.punkte, 0)}</div>
      <div style={{ color: '#ea580c' }}>Punkte / Stunde: {zahl(d.pph)}</div>
      <div>Stunden: {zahl(d.stunden)}</div>
    </div>
  )
}

export default function StatChart({ eintraege, gross }: { eintraege: Eintrag[]; gross?: boolean }) {
  const werte = letzte12(eintraege).map((e) => ({
    label: datumKurz(e.datum),
    punkte: e.punkte,
    pph: Math.round(proStunde(e) * 10) / 10,
    stunden: e.stunden,
  }))
  // Immer 12 Plätze: Einträge beginnen links, freie Plätze bleiben leer (nicht 0)
  const daten = Array.from({ length: 12 }, (_, i) => ({ pos: i, ...(werte[i] ?? { label: '', punkte: null, pph: null, stunden: null }) }))
  const pAchse = achsenBereich(werte.map((d) => d.punkte))
  const hAchse = achsenBereich(werte.map((d) => d.pph))
  const fs = gross ? 18 : 11

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={daten} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="pos" tickFormatter={(i: number) => daten[i]?.label ?? ''} tick={{ fontSize: fs }} />
        <YAxis yAxisId="l" domain={pAchse.domain} ticks={pAchse.ticks} tick={{ fontSize: fs }} stroke="#1e3a8a" width={gross ? 70 : 40} />
        <YAxis yAxisId="r" orientation="right" domain={hAchse.domain} ticks={hAchse.ticks} tick={{ fontSize: fs }} stroke="#ea580c" width={gross ? 70 : 40} />
        <Tooltip content={<InfoBox />} />
        {gross && <Legend wrapperStyle={{ fontSize: 18 }} />}
        <Line yAxisId="l" type="linear" dataKey="punkte" name="Punkte" stroke="#1e3a8a" strokeWidth={gross ? 8 : 5} dot={{ r: gross ? 9 : 5 }} isAnimationActive={false} />
        <Line yAxisId="r" type="linear" dataKey="pph" name="Punkte / Stunde" stroke="#ea580c" strokeWidth={gross ? 3 : 2} strokeDasharray={gross ? '12 8' : '6 4'} dot={{ r: gross ? 5 : 2.5, strokeDasharray: '0' }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}
