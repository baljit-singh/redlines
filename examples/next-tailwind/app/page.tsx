'use client'

import { useRef } from 'react'

export default function Page() {
  const dlg = useRef<HTMLDialogElement>(null)
  return (
    <>
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-8 py-4">
        <strong>Next + Tailwind example</strong>
        <button className="rounded-lg border border-neutral-300 px-4 py-2" onClick={() => dlg.current?.showModal()}>Open dialog</button>
      </header>
      <main className="mx-auto max-w-[1056px] px-8 py-12">
        <h1 className="text-4xl font-semibold">Inspect anything</h1>
        <p className="mt-4 leading-relaxed text-neutral-600">This paragraph is here to test text boxes. It stretches the full width of its container, but the words are shorter.</p>
        <div className="my-8 grid grid-cols-3 gap-4">
          {['one', 'two', 'three'].map((n) => (
            <div key={n} className="rounded-xl bg-white px-8 py-6 shadow-sm">
              <h3 className="mb-2 text-lg font-medium">Card {n}</h3>
              <p className="text-neutral-500">Padding 24 / 32, gap 16.</p>
            </div>
          ))}
        </div>
        <input className="rounded border px-3 py-2" placeholder="s [ ] Esc should type normally" />
      </main>
      <section className="flex min-h-screen items-center justify-center bg-indigo-50"><h2 className="text-2xl">Full-height section</h2></section>
      <dialog ref={dlg} className="m-auto rounded-xl p-8"><p>A native dialog. Esc should close it.</p><button className="mt-4 rounded border px-3 py-1" onClick={() => dlg.current?.close()}>Close</button></dialog>
    </>
  )
}
