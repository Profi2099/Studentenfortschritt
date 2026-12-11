import { useState } from 'react'

// SHA-256 des Passworts (Client-seitiger Schutz, kein Ersatz für echte Authentifizierung)
const HASH = 'a47b95f151e32c1ab558de3863f3c495a81936ba0e75c9fe9b44c721680f2af9'

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export default function Passwort({ ok }: { ok: () => void }) {
  const [pw, setPw] = useState('')
  const [falsch, setFalsch] = useState(false)

  async function pruefen(ev: React.FormEvent) {
    ev.preventDefault()
    if ((await sha256(pw)) === HASH) {
      sessionStorage.setItem('sf_ok', '1')
      ok()
    } else {
      setFalsch(true)
      setPw('')
    }
  }

  return (
    <form onSubmit={pruefen} className="form passwort">
      <h1>Studentenfortschritt</h1>
      <input type="password" autoFocus placeholder="Passwort" value={pw} onChange={(e) => { setPw(e.target.value); setFalsch(false) }} />
      {falsch && <p className="fehler">Falsches Passwort.</p>}
      <button type="submit">Öffnen</button>
    </form>
  )
}
