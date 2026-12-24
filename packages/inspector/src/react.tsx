import { useEffect } from 'react'
import type { InspectorOptions } from './index'

/**
 * React convenience wrapper:  <Inspector />
 * Renders nothing. In development it loads and starts the inspector, and removes
 * it when the component unmounts. In production it does nothing at all.
 *
 * Bundlers swap `process.env.NODE_ENV` for "production" in a production build, see
 * that the import below can never run, and leave redlines out of the site's files.
 * That only works while the check is written out exactly like this, right around the import.
 */
export function Inspector(props: InspectorOptions): null {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      let gone = false // removed before it finished loading (React's dev mode mounts everything twice)
      let stop = () => {}
      import('./index').then(({ initInspector }) => {
        if (!gone) stop = initInspector(props).destroy
      })
      return () => {
        gone = true
        stop()
      }
    }
    // Options are read once, when the inspector starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
