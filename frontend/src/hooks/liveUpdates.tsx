import { useState, type ReactNode } from 'react'
import { config } from '../config'
import { LiveUpdatesContext } from './liveUpdatesContext'

const STORAGE_KEY = 'qm.live'

function readStored(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'false'
  } catch {
    return true
  }
}

/** Holds the "Live updates" switch. The choice is remembered per browser. */
export function LiveUpdatesProvider({ children }: { children: ReactNode }) {
  const [live, setLiveState] = useState(readStored)

  const setLive = (next: boolean) => {
    setLiveState(next)
    try {
      localStorage.setItem(STORAGE_KEY, String(next))
    } catch {
      // Storage can be unavailable (private mode, sandboxed frames). Not critical.
    }
  }

  return (
    <LiveUpdatesContext value={{ live, setLive, interval: live ? config.pollIntervalMs : false }}>{children}</LiveUpdatesContext>
  )
}
