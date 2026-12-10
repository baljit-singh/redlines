'use client'

import { Agentation } from 'agentation'
import { Inspector } from 'redlines/react'

// Dev tools mounted side by side: our inspector + Agentation.
export function DevTools() {
  return (
    <>
      <Inspector />
      <Agentation />
    </>
  )
}
