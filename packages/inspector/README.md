# redlines

A Figma-style inspector for websites in development. Hover any element to see its properties; hold **Option** to see pixel distances.

- Works with any framework (React, Next.js, Vue, Svelte, plain HTML). No dependencies.
- Keyboard-driven and click-free, so it runs alongside [Agentation](https://agentation.com).
- Runs only on `localhost` / `127.0.0.1` / `*.local` (and the React wrapper only in development), so it never reaches visitors.

## Install

```sh
npm install -D redlines
```

## Use

### Next.js (App Router)

```tsx
// app/dev-tools.tsx
'use client'
import { Inspector } from 'redlines/react'
export function DevTools() {
  return <Inspector />
}
```

```tsx
// app/layout.tsx
import { DevTools } from './dev-tools'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <DevTools />
      </body>
    </html>
  )
}
```

`<Inspector />` renders nothing in production builds.

### Vite + React

```tsx
import { Inspector } from 'redlines/react'

function App() {
  return (
    <>
      <Inspector />
      {/* your app */}
    </>
  )
}
```

### Any other framework, or plain HTML

```ts
import { initInspector } from 'redlines'

if (import.meta.env.DEV) initInspector()
```

Or with a script tag (served from your own `node_modules`):

```html
<script type="module">
  import { initInspector } from '/node_modules/redlines/dist/index.js'
  initInspector()
</script>
```

To remove it again: `const inspector = initInspector(); inspector.destroy()`.

## Shortcuts

| Key | Action |
|---|---|
| **Option + I** (or the button, bottom-left) | Inspector on / off |
| Hover | Outline, size, padding (green) and margin (orange), properties panel |
| **[** / **]** | Select parent / go back to child |
| Hold **Option** | Distances to the container |
| While holding **Option**: **[** / **]** | Measure text from its words (hug) / from its box (default). Resets when you let go of Option |
| **Option + P** | Pin the hovered element (purple). Again on the pinned element: unpin. On another element: move the pin there |
| Pin, then hover another and hold **Option** | Distance between the two |
| **Esc** | Unpin |

- Keys are ignored while you type in a text field, and the panel hides while you type (e.g. in Agentation's comment box).
- **Esc** only belongs to the inspector while something is pinned, so your site's modals still close.
- Click a value in the panel to copy it.

## Options

```ts
initInspector({
  force: true, // run on any host, not just localhost
  shortcuts: { toggle: 'KeyK', pin: 'KeyM' }, // physical key codes (event.code); toggle and pin are used with Option
  ignore: ['.my-other-dev-tool'], // never highlight these (Agentation is ignored already)
})
```

`<Inspector />` takes the same options as props.
