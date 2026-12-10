'use client'

/**
 * Tricky cases for the inspector (Step 9). Open http://localhost:3000/edge
 */
export default function Edge() {
  return (
    <>
      {/* The page body uses grid, and a site rule targets the body's last child. */}
      <style>{`
        body { display: grid; grid-template-columns: 1fr; }
        body > *:last-child { scroll-margin-bottom: 0; }
        .rotated { transform: rotate(6deg); }
        .scaled { transform: scale(1.1); transform-origin: top left; }
      `}</style>
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white/90 px-8 py-4 backdrop-blur">
        <strong>Edge cases</strong>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 rounded-lg border border-neutral-300 px-3 py-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 3" />
            </svg>
            With icon
          </button>
          <button popoverTarget="pop" className="rounded-lg border border-neutral-300 px-3 py-2">Open popover</button>
        </div>
      </header>
      <main className="mx-auto max-w-[1056px] px-8 py-12">
        <h1 className="text-3xl font-semibold">Sticky header, transforms, SVG, popover</h1>
        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="scaled rounded-xl bg-white px-8 py-6 shadow-sm" data-testid="scaled">
            <h3 className="text-lg font-medium">Scaled 1.1×</h3>
            <p className="text-neutral-500">Padding 24 / 32</p>
          </div>
          <div className="rotated rounded-xl bg-white px-8 py-6 shadow-sm" data-testid="rotated">
            <h3 className="text-lg font-medium">Rotated 6°</h3>
            <p className="text-neutral-500">Padding 24 / 32</p>
          </div>
          <div className="rounded-xl bg-white px-8 py-6 shadow-sm" data-testid="plain">
            <h3 className="text-lg font-medium">Plain</h3>
            <p className="text-neutral-500">Padding 24 / 32</p>
          </div>
        </div>
        {Array.from({ length: 12 }, (_, i) => (
          <p key={i} className="mt-6 leading-relaxed text-neutral-600">
            Scroll filler paragraph {i + 1}. Scroll down and hover the sticky header to check the outline stays on it.
          </p>
        ))}
      </main>
      <div id="pop" popover="auto" className="m-auto rounded-xl border border-neutral-200 bg-white p-8 shadow-lg">
        <p>A native popover. Hover me with the inspector on.</p>
      </div>
    </>
  )
}
