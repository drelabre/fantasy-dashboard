import { useCallback } from 'react'
import { soundEngine } from '../audio/soundEngine'

export function useSound() {
  const ensureStarted = useCallback(async () => {
    if (!soundEngine.started) await soundEngine.start()
  }, [])

  return { soundEngine, ensureStarted }
}
