// The test sites. Every site is the same locked test page, so the checks are shared;
// only the names redlines should show (class, token or plain value) differ per styling.
// Sites without Tailwind use plain class names: where a check names a Tailwind class, use these instead.
const PLAIN_CSS = {
  '#cards article span.uppercase': '#cards .card__tag',
  '#overlap .z-20': '#overlap .stack--front',
  '#overlap span.absolute': '#overlap .count',
  '#scroll .overflow-y-auto': '#scroll .chat',
  '.fixed.bottom-6.left-6': '.fixed-pill',
  '#carousel .overflow-hidden': '#carousel .carousel',
  '#carousel .shrink-0': '#carousel .slide',
  '#carousel p.text-white\\/80': '#carousel .slide__text',
  '#tilt .shrink-0:nth-child(2)': '#tilt .lesson:nth-child(2)',
  '#steps li.bg-brand-soft': '#steps li.is-active',
  '#steps li .bg-brand.h-full:not(.w-full)': '#steps .track__fill.is-filling',
  '#transforms .scale-75': '#transforms .shape--small',
  '#transforms .scale-125': '#transforms .shape--big',
  '#transforms .-rotate-45': '#transforms .shape--turn',
  '#units .space-y-4 > div:nth-child(1)': '#units .units > div:nth-child(1)',
  '#units .space-y-4 > div:nth-child(2)': '#units .units > div:nth-child(2)',
  '#units .md\\:p-10': '#units .responsive',
  '#edge p.break-words': '#edge .long-text',
  '#edge p.truncate': '#edge .ellipsis',
  '#edge .text-\\[9px\\]': '#edge .new-badge',
  '#edge .space-y-6 > div:first-child > span': '#edge .tiny__row > span',
  'dialog button.bg-rose-600': 'dialog .btn--danger',
  '#ascii .font-mono': '#ascii .episode__number',
  '#parallax .sticky': '#parallax .parallax__stage',
  '#parallax .aspect-\\[4\\/5\\]': '#parallax .photo',
}

// CSS Modules scramble class names to File_name__hash (e.g. Cards_card__tag__xaNF2), so match on "_name__".
// (is-filling has no CSS of its own, so it keeps its plain name.)
const modules = (map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.replace(/\.([\w-]+)/g, (m, n) => (n === 'is-filling' ? m : `[class*="_${n}__"]`))]))

export const SITES = [
  {
    id: 1, name: 'Vite + React · Tailwind v4 + custom tokens', url: 'http://localhost:5180/test.html',
    start: 'npm run dev in ~/redlines-playground',
    names: 'tailwind', shadowSmLayers: 2,
  },
  {
    id: 2, name: 'Vite + React · Tailwind v3 + custom tokens', url: 'http://localhost:5181/',
    start: 'npm run dev in ~/redlines-sites/vite-react-tailwind3',
    names: 'tailwind', shadowSmLayers: 1,
  },
  {
    id: 3, name: 'Vite + React · CSS variables, no Tailwind', url: 'http://localhost:5182/',
    start: 'npm run dev in ~/redlines-sites/vite-react-cssvars',
    names: 'cssvars', shadowSmLayers: 1,
    // Same page, but plain class names: where a check names a Tailwind class, use this instead.
    sel: PLAIN_CSS,
  },
  {
    id: 4, name: 'Vite + React · Raw CSS, no tokens', url: 'http://localhost:5183/',
    start: 'npm run dev in ~/redlines-sites/vite-react-rawcss',
    names: 'raw', shadowSmLayers: 1, sel: PLAIN_CSS,
  },
  {
    id: 5, name: 'Vite + React · styled-components', url: 'http://localhost:5184/',
    start: 'npm run dev in ~/redlines-sites/vite-react-styled',
    names: 'raw', shadowSmLayers: 1, sel: PLAIN_CSS,
  },
  {
    id: 6, name: 'Vite + React · shadcn/ui', url: 'http://localhost:5185/',
    start: 'npm run dev in ~/redlines-sites/vite-react-shadcn',
    names: 'shadcn', shadowSmLayers: 2,
    sel: {
      '#steps li.bg-brand-soft': '#steps li.bg-accent',
      '#steps li .bg-brand.h-full:not(.w-full)': '#steps li .bg-primary.h-full:not(.w-full)',
      'dialog button.bg-rose-600': 'dialog button.bg-destructive',
    },
  },
  {
    id: 7, name: 'Next.js · Tailwind v4 + custom tokens', url: 'http://localhost:5186/',
    start: 'npm run dev in ~/redlines-sites/next-tailwind4',
    names: 'tailwind', shadowSmLayers: 2,
  },
  {
    id: 8, name: 'Next.js · CSS Modules', url: 'http://localhost:5187/',
    start: 'npm run dev in ~/redlines-sites/next-cssmodules',
    names: 'raw', shadowSmLayers: 1, sel: modules(PLAIN_CSS),
  },
  {
    id: 9, name: 'Astro · Tailwind v4 + custom tokens (no Agentation)', url: 'http://localhost:5188/',
    start: 'npm run dev in ~/redlines-sites/astro-tailwind4',
    names: 'tailwind', shadowSmLayers: 2, agentation: false,
  },
  {
    id: 10, name: 'Astro · Raw CSS (no Agentation)', url: 'http://localhost:5189/',
    start: 'npm run dev in ~/redlines-sites/astro-rawcss',
    names: 'raw', shadowSmLayers: 1, sel: PLAIN_CSS, agentation: false,
  },
  {
    id: 11, name: 'Plain HTML · Tailwind v4 from a CDN (no Agentation)', url: 'http://localhost:5190/',
    start: 'python3 -m http.server 5190 in ~/redlines-sites/html-tailwind-cdn',
    names: 'tailwind', shadowSmLayers: 2, agentation: false,
  },
  {
    id: 12, name: 'Plain HTML · Raw CSS (no Agentation)', url: 'http://localhost:5191/',
    start: 'python3 -m http.server 5191 in ~/redlines-sites/html-rawcss',
    names: 'raw', shadowSmLayers: 1, sel: PLAIN_CSS, agentation: false,
  },
  {
    id: 13, name: 'Vite + Vue · Scoped CSS + variables (no Agentation)', url: 'http://localhost:5192/',
    start: 'npm run dev in ~/redlines-sites/vite-vue',
    names: 'cssvars', shadowSmLayers: 1, sel: PLAIN_CSS, agentation: false,
  },
  {
    id: 14, name: 'SvelteKit · Scoped CSS + variables (no Agentation)', url: 'http://localhost:5193/',
    start: 'npm run dev in ~/redlines-sites/sveltekit',
    names: 'cssvars', shadowSmLayers: 1, sel: PLAIN_CSS, agentation: false,
  },
]

// What the panel should say for each naming style. `null` = this check doesn't apply.
export const NAMES = {
  tailwind: {
    tagColor: 'text-brand(#4F46E5)',
    mutedColor: 'text-muted(#71717A)',
    stepBg: 'bg-brand-soft(#EEF2FF)',
    cardRadius: 'rounded-card(16)',
    titleSize: 'text-lg(18)', titleWeight: 'font-semibold(600)', titleColor: 'text-ink(#18181B)',
    cardPadding: 'p-6(24)',
    buttonPadding: 'py-3(12)px-5(20)', buttonBg: 'bg-brand(#4F46E5)', buttonRadius: 'rounded-lg(8)', buttonShadow: 'shadow-md',
    glassBg: 'bg-white/10(#FFFFFF10%)', slideText: 'text-white/80(#FFFFFF80%)',
    epSize: 'text-[10px](10)', newSize: 'text-[9px](9)', parallaxBg: 'bg-[#eeede8](#EEEDE8)',
    respNarrow: 'p-4(16)', respWide: 'md:p-10(40)',
    backdropBg: 'backdrop:bg-black/40(#00000040%)',
  },
  // CSS variables: the token name without "--", then the value. Raw values show on their own.
  cssvars: {
    tagColor: 'brand(#4F46E5)',
    mutedColor: 'muted(#71717A)',
    stepBg: 'brand-soft(#EEF2FF)',
    cardRadius: 'radius-card(16)',
    titleSize: 'text-lg(18)', titleWeight: 'weight-semibold(600)', titleColor: 'ink(#18181B)',
    cardPadding: 'space-6(24)',
    buttonPadding: 'space-3(12)space-5(20)', buttonBg: 'brand(#4F46E5)', buttonRadius: 'radius-md(8)', buttonShadow: 'shadow-md',
    glassBg: '#FFFFFF10%', slideText: '#FFFFFF80%',
    epSize: '10', newSize: '9', parallaxBg: '#EEEDE8',
    respNarrow: 'space-4(16)', respWide: '40',
    backdropBg: '#00000040%',
  },
  // Raw CSS: no names at all, just the values.
  raw: {
    tagColor: '#4F46E5', mutedColor: '#71717A', stepBg: '#EEF2FF', cardRadius: '16',
    titleSize: '18', titleWeight: '600', titleColor: '#18181B',
    cardPadding: '2424',
    buttonPadding: '1220', buttonBg: '#4F46E5', buttonRadius: '8', buttonShadow: '046-1#00000010%',
    glassBg: '#FFFFFF10%', slideText: '#FFFFFF80%',
    epSize: '10', newSize: '9', parallaxBg: '#EEEDE8',
    respNarrow: '1616', respWide: '4040',
    backdropBg: '#00000040%',
  },
  // shadcn/ui: its own colour names (oklch variables, shown as hex) and radius from --radius.
  shadcn: {
    tagColor: 'text-primary(#171717)', mutedColor: 'text-muted-foreground(#737373)', stepBg: 'bg-accent(#F5F5F5)', cardRadius: 'rounded-xl(14)',
    titleSize: 'text-lg(18)', titleWeight: 'font-semibold(600)', titleColor: 'text-foreground(#0A0A0A)',
    cardPadding: 'p-6(24)',
    buttonPadding: 'py-3(12)px-5(20)', buttonBg: 'bg-primary(#171717)', buttonRadius: 'rounded-lg(10)', buttonShadow: 'shadow-md',
    glassBg: 'bg-white/10(#FFFFFF10%)', slideText: 'text-white/80(#FFFFFF80%)',
    epSize: 'text-[10px](10)', newSize: 'text-[9px](9)', parallaxBg: 'bg-[#eeede8](#EEEDE8)',
    respNarrow: 'p-4(16)', respWide: 'md:p-10(40)',
    backdropBg: 'backdrop:bg-black/40(#00000040%)',
  },
}
