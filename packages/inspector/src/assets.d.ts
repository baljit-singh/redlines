// Vite turns `?inline` imports into a data: URL string at build time.
/** The package version, filled in at build time (vite.config.ts). */
declare const __VERSION__: string

declare module '*?inline' {
  const src: string
  export default src
}
