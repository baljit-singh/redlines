import { useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Inspector } from 'redlines/react'

const card: React.CSSProperties = { background: '#fff', borderRadius: 12, padding: '24px 32px', boxShadow: '0 1px 3px rgba(0,0,0,.08)' }

function App() {
  const dlg = useRef<HTMLDialogElement>(null)
  return (
    <div style={{ background: '#fafafa' }}>
      <Inspector />
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 32px', background: '#fff', borderBottom: '1px solid #e5e5e5' }}>
        <strong>Vite + React example</strong>
        <button onClick={() => dlg.current?.showModal()}>Open dialog</button>
      </header>
      <main style={{ maxWidth: 1056, margin: '0 auto', padding: '48px 32px' }}>
        <h1>Inspect anything</h1>
        <p>This paragraph is here to test text boxes. It stretches the full width of its container, but the words are shorter.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, margin: '32px 0' }}>
          {['one', 'two', 'three'].map((n) => (
            <div key={n} style={card}><h3 style={{ margin: '0 0 8px' }}>Card {n}</h3><p style={{ margin: 0, color: '#555' }}>Padding 24 / 32, gap 16.</p></div>
          ))}
        </div>
        <input placeholder="s [ ] Esc should type normally" />
      </main>
      <section style={{ minHeight: '100vh', background: '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><h2>Full-height section</h2></section>
      <dialog ref={dlg}><p>A native dialog. Esc should close it.</p><button onClick={() => dlg.current?.close()}>Close</button></dialog>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
