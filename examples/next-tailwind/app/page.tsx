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

        {/* Option + Shift test cases. Hover the named box, hold Option + Shift. Rules: docs/option-shift-rules.md */}
        <h2 className="mt-16 text-2xl font-semibold">Option + Shift: nearest neighbour</h2>
        <p className="mt-2 text-neutral-600">Hover the box named in each case, hold Option + Shift, and compare with “Expect”.</p>
        <div className="mt-8 grid grid-cols-2 gap-8">
          <Case n={1} title="Row (in line, closest wins)" expect="B: 16 left and 16 right. A: only 16 right (C is further, so ignored).">
            <div className="flex gap-4">{['A', 'B', 'C'].map((t) => <Box key={t}>{t}</Box>)}</div>
          </Case>
          <Case n={2} title="Stack (up and down)" expect="Subtext: 8 up (to Title) and 12 down (to Button).">
            <div className="flex flex-col items-start">
              <h3 className="text-lg font-medium">Title</h3>
              <p className="mt-2 text-neutral-500">Subtext</p>
              <button className="mt-3 rounded border px-3 py-1">Button</button>
            </div>
          </Case>
          <Case n={3} title="Diagonal (not in line)" expect="A: nothing. B sits below-right of A and shares none of its width or height.">
            <div className="relative h-40">
              <Box className="absolute left-0 top-0">A</Box>
              <Box className="absolute left-32 top-24">B</Box>
            </div>
          </Case>
          <Case n={4} title="Partly in line" expect="A: 24 right to B. B only shares part of A’s height, which is enough. The line sits in the shared part.">
            <div className="flex items-start gap-6">
              <Box className="h-24">A</Box>
              <Box className="mt-12">B</Box>
            </div>
          </Case>
          <Case n={5} title="Touching (gap 0)" expect="A: nothing. The gap to B is 0, and zeros are hidden.">
            <div className="flex"><Box>A</Box><Box>B</Box></div>
          </Case>
          <Case n={6} title="Overlapping" expect="A: nothing. B overlaps A, so it’s skipped.">
            <div className="flex"><Box>A</Box><Box className="-ml-6">B</Box></div>
          </Case>
          <Case n={7} title="Different parents (bigger wrappers)" expect="A: nothing. A and B each sit in their own padded panel, so they aren’t neighbours. Hover a grey panel instead (16 between them), or use pin.">
            <div className="flex gap-4"><div className="rounded-lg bg-neutral-100 p-3"><Box>A</Box></div><div className="rounded-lg bg-neutral-100 p-3"><Box>B</Box></div></div>
          </Case>
          <Case n={9} title="Invisible wrapper" expect="Hover the row (between the boxes): 16 up to this case’s title and 16 down to this text. The row sits in a same-size wrapper, which is skipped.">
            <div><div className="flex gap-4">{['A', 'B'].map((t) => <Box key={t}>{t}</Box>)}</div></div>
          </Case>
          <Case n={8} title="Wrapping row" expect="C: 16 left (to B) only. D wrapped to the next line, below-left, so it’s diagonal.">
            <div className="flex w-72 flex-wrap gap-4">{['A', 'B', 'C', 'D'].map((t) => <Box key={t}>{t}</Box>)}</div>
          </Case>
        </div>
      </main>
      <section className="flex min-h-screen items-center justify-center bg-indigo-50"><h2 className="text-2xl">Full-height section</h2></section>
      <dialog ref={dlg} className="m-auto rounded-xl p-8"><p>A native dialog. Esc should close it.</p><button className="mt-4 rounded border px-3 py-1" onClick={() => dlg.current?.close()}>Close</button></dialog>
    </>
  )
}

function Case({ n, title, expect, children }: { n: number; title: string; expect: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-dashed border-neutral-300 p-6">
      <p className="text-sm font-medium text-neutral-500">Case {n} · {title}</p>
      <div className="mt-4">{children}</div>
      <p className="mt-4 text-sm text-neutral-600"><strong>Expect:</strong> {expect}</p>
    </section>
  )
}

function Box({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex h-16 w-16 items-center justify-center rounded-lg bg-white font-medium shadow-sm ${className}`}>{children}</div>
}
