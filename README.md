# redlines

Inspect your site while you build it. Hover any element to see its size, padding, margin and styles, and measure the spacing around it.

- Shows Tailwind classes and CSS variables by reading your site's CSS. Design tokens show up too, if they're set up as CSS variables.
- Works with React, Next.js, Astro and plain HTML. No dependencies.
- It's a dev-only tool that runs on localhost while you build and never shows up in production.

## Made to pair with Agentation

Use redlines to spot what's off, and [Agentation](https://agentation.com) to tell your AI agent what to fix.

- redlines never uses clicks, so you can annotate with Agentation while both are on.
- Its button sits right above Agentation's and moves with it. You can drag it away, or drop it back to group them again.

You don't need Agentation to use redlines. It works just as well on its own whenever you want to check spacing, sizes and styles.

## Install

Paste this to your AI agent:

```text
Install redlines-kit as a dev dependency and set it up by following the README in node_modules/redlines-kit. Then start the site and check that the redlines button shows up on the page. When it works, tell me in one or two lines how to inspect styles and measure spacing.
```

Or install it yourself, then follow the steps for your framework below:

```sh
npm install -D redlines-kit
```

## Set up

### React

Add `<Inspector />` once, anywhere in your app. It renders nothing in production.

```tsx
import { Inspector } from 'redlines-kit/react'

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
import { Inspector } from 'redlines-kit/react'

export function DevTools() {
  return <Inspector />
}
```

### Astro

Add this to your layout, just before `</body>`.

```html
<script>
  if (import.meta.env.DEV) import('redlines-kit').then(({ initInspector }) => initInspector())
</script>
```

### Plain HTML

Your local server needs to serve the `node_modules` folder.

```html
<script type="module">
  if (location.hostname === 'localhost') {
    import('/node_modules/redlines-kit/dist/index.js').then(({ initInspector }) => initInspector())
  }
</script>
```

## Shortcuts

Press **⌥ R** to start, then hover anything. On Windows, use **Alt** instead of **⌥**.

| Shortcut | What it does |
|---|---|
| `⌥ R` | Turn redlines on or off |
| Hold `⌥` | Measure the spacing to the parent container |
| Hold `⌥ Shift` | Measure the spacing to the nearest siblings |
| `⌥ S` | Show or hide the Styles panel |
| `⌥ P` | Pin an element, then hover any other element on the page to measure the spacing between them |
| `[` | Move to the parent element |
| `]` | Move to the child element |

The Styles panel hides while you measure. Shortcuts are ignored while you type in a text field.

## Settings

All optional. Add them to the line you used during setup.

| Setting | What it does |
|---|---|
| `shortcuts` | Change the keys, using [key codes](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code) |
| `ignore` | Skip elements you never want to inspect, by CSS selector |
| `force` | Run on addresses other than localhost. Anyone who can open that address will see redlines |

```tsx
// React and Next.js
<Inspector shortcuts={{ toggle: 'KeyK' }} ignore={['.my-dev-toolbar']} />

// Astro and plain HTML
initInspector({ shortcuts: { toggle: 'KeyK' }, ignore: ['.my-dev-toolbar'] })
```

This turns redlines on with `⌥ K` instead of `⌥ R`. You can also change `styles` (`⌥ S`), `pin` (`⌥ P`), `parent` (`[`) and `child` (`]`).

## License

[MIT](./LICENSE)
