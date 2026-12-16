import { useEffect, useRef, useState } from 'react'

export default function useLivePolling(load, interval = 4000, version, revision) {
  const [state, setState] = useState({ data: null, error: '', lastUpdated: null })
  const loader = useRef(load)
  loader.current = load
  useEffect(() => {
    let active = true
    let running = false
    async function poll() {
      if (running) return
      running = true
      try {
        const data = await loader.current()
        if (active) setState({ data, error: '', lastUpdated: new Date() })
      } catch (error) {
        if (active) setState(previous => ({ ...previous, error: error.message }))
      } finally {
        running = false
      }
    }
    void poll()
    const timer = setInterval(poll, interval)
    return () => { active = false; clearInterval(timer) }
  }, [interval, version, revision])
  return state
}
