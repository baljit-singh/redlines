# redlines

Inspect your site while you build it. Hover any element to see its size, padding, margin and styles, and measure the spacing around it.

- Shows Tailwind classes and CSS variables by reading your site's CSS. Design tokens show up too, if they're set up as CSS variables.
- Works with React, Next.js, Astro and plain HTML. No dependencies.
- It's a dev-only tool that runs on localhost while you build and never shows up in production.

## Made to pair with Agentation

Use redlines to spot what's off, and [Agentation](https://agentation.com) to tell your AI agent what to fix.

- redlines never uses clicks, so you can annotate with Agentation while both are on.
- Its button sits right above Agentation's and moves with it. You can drag it away, or drop it back to group them again.

redlines works just as well on its own, including on plain HTML sites, where there's no React for Agentation to run on.

## Install

```sh
npm install -D redlines
```

## Set up

### React

Add `<Inspector />` once, anywhere in your app. It renders nothing in production.

```tsx
import { Inspector } from 'redlines/react'

export default function App() {
  return (
    <>
      {/* your app */}
      <Inspector />
    </>
  )
}
```

### Next.js (App Router)

Create a small client component, then add `<DevTools />` just before `</body>` in `app/layout.tsx`.

```tsx
// app/dev-tools.tsx
'use client'
import { Inspector } from 'redlines/react'

export function DevTools() {
  return <Inspector />
}
```

### Astro

Add this to your layout, just before `</body>`.

```html
<script>
  if (import.meta.env.DEV) import('redlines').then(({ initInspector }) => initInspector())
</script>
```

### Plain HTML

Your local server needs to serve the `node_modules` folder.

```html
<script type="module">
  import { initInspector } from '/node_modules/redlines/dist/index.js'
  initInspector()
</script>
```

## Shortcuts

Press **⌥ R** to start, then hover anything. On Windows, use **Alt** instead of **⌥**.

| Shortcut | What it does |
|---|---|
| `⌥ R` | Turn redlines on or off |
| Hold `⌥` | Measure to the parent container |
| Hold `⌥ Shift` | Measure to the nearest siblings |
| `⌥ S` | Show or hide the Styles panel |
| `⌥ P` | Pin an element, then hover any other element on the page to measure between them |
| `[` | Move to the parent element |
| `]` | Move to the child element |

The Styles panel hides while you measure. Shortcuts are ignored while you type in a text field.

## Settings

All optional. Pass them to `initInspector()`, or as props on `<Inspector />`.

| Setting | What it does |
|---|---|
| `shortcuts` | Change the keys, using [key codes](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code) |
| `ignore` | Skip elements you never want to inspect, by CSS selector |
| `force` | Run on addresses other than localhost. Anyone who can open that address will see redlines |

```ts
initInspector({
  shortcuts: { toggle: 'KeyK' }, // ⌥ K instead of ⌥ R
  ignore: ['.my-dev-toolbar'],
})
```

The keys you can change are `toggle`, `styles`, `pin`, `parent` and `child`.

## License

[MIT](./LICENSE)
