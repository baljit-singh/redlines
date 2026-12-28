# redlines

Inspect your site while you build it by hovering any element to see its spacing, size and styles.

<p><img src="https://raw.githubusercontent.com/baljit-singh/redlines/main/docs/images/redlines-demo.webp" alt="Hovering elements with redlines to see their spacing, size and styles" width="672"></p>

- Shows Tailwind classes and CSS variables by reading your site's CSS. Design tokens show up too, if they're set up as CSS variables. All measurements are in pixels.
- Works with React, Next.js, Astro, Vue, Svelte and HTML. No dependencies.
- It's a dev-only tool that runs on localhost while you build and never shows up in production.

## Pairs with Agentation

Use redlines to spot what's off, and [Agentation](https://agentation.com) to tell your AI agent what to fix. redlines never uses clicks, so you can annotate while both are on.

<p><img src="https://raw.githubusercontent.com/baljit-singh/redlines/main/docs/images/redlines-with-agentation-demo.webp" alt="Using redlines and Agentation together on the same page" width="672"></p>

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

Add `<Inspector />` once, anywhere in your app.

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

Create this component, then add `<DevTools />` just before `</body>` in `app/layout.tsx`.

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

### Vue

Add this at the end of `src/main.js`.

```js
if (import.meta.env.DEV) import('redlines-kit').then(({ initInspector }) => initInspector())
```

### Svelte

Add this to `src/hooks.client.js`, and create the file if you don't have one. If you don't use SvelteKit, add it at the end of `src/main.js` instead.

```js
if (import.meta.env.DEV) import('redlines-kit').then(({ initInspector }) => initInspector())
```

### HTML

Add this just before `</body>`, and start your local server from the folder that contains `node_modules`.

```html
<script type="module">
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    import('/node_modules/redlines-kit/dist/index.js').then(({ initInspector }) => initInspector())
  }
</script>
```

If you open the HTML file directly, without a local server, add this instead. There's nothing to install.

```html
<script type="module">
  if (location.protocol === 'file:') {
    import('https://cdn.jsdelivr.net/npm/redlines-kit/dist/index.js')
      .then(({ initInspector }) => initInspector({ force: true }))
  }
</script>
```

This loads redlines from the web, so you need to be online. Token names won't show if your CSS is in a separate file.

## Shortcuts

On Windows, use **Alt** instead of **⌥**.

<table>
<thead>
<tr>
<th width="220" align="left">Shortcut</th>
<th width="668" align="left">What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>⌥ R</code></td>
<td>Turn redlines on or off</td>
</tr>
<tr>
<td><code>⌥ S</code></td>
<td>Show or hide the Styles panel</td>
</tr>
<tr>
<td>Hold <code>⌥</code></td>
<td>Show the spacing to the parent</td>
</tr>
<tr>
<td>Hold <code>⌥ Shift</code></td>
<td>Show the spacing to the siblings</td>
</tr>
<tr>
<td><code>⌥ P</code></td>
<td>Pin an element to measure the distance to any other</td>
</tr>
<tr>
<td><code>[</code></td>
<td>Move to the parent element</td>
</tr>
<tr>
<td><code>]</code></td>
<td>Back to the child element</td>
</tr>
</tbody>
</table>

> [!NOTE]
> Browsers add a little room around inline text, such as labels, links and badges. The space you see there can be a few pixels more than in your CSS, and can vary between browsers.

## Settings

All optional. Pass them to `<Inspector />` or `initInspector()`, as shown below.

<table>
<thead>
<tr>
<th width="220" align="left">Setting</th>
<th width="668" align="left">What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>shortcuts</code></td>
<td>Change the keys, using <a href="https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code">key codes</a></td>
</tr>
<tr>
<td><code>ignore</code></td>
<td>Skip elements you never want to inspect, by CSS selector</td>
</tr>
<tr>
<td><code>force</code></td>
<td>Run on addresses other than localhost. Anyone who can open that address will see redlines</td>
</tr>
</tbody>
</table>

```tsx
// React and Next.js
<Inspector shortcuts={{ toggle: 'KeyK' }} ignore={['.my-dev-toolbar']} />

// Astro, Vue, Svelte and HTML
initInspector({ shortcuts: { toggle: 'KeyK' }, ignore: ['.my-dev-toolbar'] })
```

This turns redlines on with `⌥ K` instead of `⌥ R`. You can also change `styles` (`⌥ S`), `pin` (`⌥ P`), `parent` (`[`) and `child` (`]`).

## License

[MIT](./LICENSE)
