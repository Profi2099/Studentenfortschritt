import XLSX from 'xlsx-js-style'
import type { Eintrag, Kurs, Student } from './types'
import { abschnittName, datumLang, neuesterZuerst } from './util'

const rahmen = {
  top: { style: 'thin', color: { rgb: 'BBBBBB' } },
  bottom: { style: 'thin', color: { rgb: 'BBBBBB' } },
  left: { style: 'thin', color: { rgb: 'BBBBBB' } },
  right: { style: 'thin', color: { rgb: 'BBBBBB' } },
}

export function exportEintraege(kurse: Kurs[], studenten: Student[], eintraege: Eintrag[]) {
  const kopf = ['Datum', 'Student', 'Kurs', 'Stunden', 'Punkte', 'Punkte/Std', 'Abschnitt']
  const zeilen = [...eintraege].sort(neuesterZuerst).map((e) => {
    const s = studenten.find((x) => x.id === e.student_id)
    const k = kurse.find((x) => x.id === s?.kurs_id)
    return [datumLang(e.datum), s?.name ?? '', k?.name ?? '', e.stunden, e.punkte,
      e.stunden > 0 ? Math.round((e.punkte / e.stunden) * 10) / 10 : 0, abschnittName(k, e.abschnitt)]
  })
  const ws = XLSX.utils.aoa_to_sheet([kopf, ...zeilen])
  const zahlSpalten = [3, 4, 5]
  const range = XLSX.utils.decode_range(ws['!ref']!)
  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const ref = XLSX.utils.encode_cell({ r, c })
      const cell = ws[ref]
      if (!cell) continue
      cell.s = r === 0
        ? { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '1F3864' } }, border: rahmen, alignment: { horizontal: zahlSpalten.includes(c) ? 'right' : 'left' } }
        : { fill: { fgColor: { rgb: r % 2 ? 'FFFFFF' : 'EEF2F9' } }, border: rahmen, alignment: { horizontal: zahlSpalten.includes(c) ? 'right' : 'left' } }
    }
  }
  ws['!cols'] = [{ wch: 12 }, { wch: 28 }, { wch: 24 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 10 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Einträge')
  XLSX.writeFile(wb, `Studentenfortschritt_${new Date().toISOString().slice(0, 10)}.xlsx`)
}
