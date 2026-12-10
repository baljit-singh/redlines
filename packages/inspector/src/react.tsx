import { useEffect } from 'react'
import { initInspector, type InspectorOptions } from './index'

/**
 * False for production builds (bundlers set NODE_ENV to "production").
 * If NODE_ENV isn't available at all, we allow it: the localhost-only
 * safety switch inside initInspector still keeps it away from visitors.
 */
export function isDevelopment(env: string | undefined): boolean {
  return env !== 'production'
}

// Read NODE_ENV safely: `process` doesn't exist in plain browsers.
const nodeEnv = (): string | undefined => (typeof process !== 'undefined' ? process.env.NODE_ENV : undefined)

/**
 * React convenience wrapper:  <Inspector />
 * Renders nothing. In development it starts the inspector, and removes it
 * when the component unmounts. In production builds it does nothing at all.
 */
export function Inspector(props: InspectorOptions): null {
  useEffect(() => {
    if (!isDevelopment(nodeEnv())) return
    const inspector = initInspector(props)
    return () => inspector.destroy()
    // Options are read once, when the inspector starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
