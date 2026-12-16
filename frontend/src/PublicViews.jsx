import PredictionLabel from './PredictionLabel'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import useLivePolling from './hooks/useLivePolling'

const api = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
async function get(path) {
  const response = await fetch(api + path, { cache: 'no-store' })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message)
  return data
}

function useNotification(value) {
  const previous = useRef(null)
  const context = useRef(null)
  const [enabled, setEnabled] = useState(false)
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    if (!value || value === previous.current) return
    const isNew = previous.current !== null
    previous.current = value
    if (!isNew) return
    setChanged(true)
    if (!enabled || context.current?.state !== 'running') return
    const audio = context.current
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    tone.frequency.value = 740
    gain.gain.setValueAtTime(0.12, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.32)
    tone.connect(gain).connect(audio.destination)
    tone.start()
    tone.stop(audio.currentTime + 0.32)
  }, [value, enabled])
  useEffect(() => () => { void context.current?.close(); context.current = null }, [])
  async function toggle() {
    if (enabled) return setEnabled(false)
    context.current ??= new AudioContext()
    await context.current.resume()
    setEnabled(true)
  }
  return { enabled, changed, toggle }
}

export function Display() {
  const { data, error, lastUpdated } = useLivePolling(() => get('/display'))
  const notice = useNotification(data?.nowServing.map(row => row.tokenNumber).join(',') || (data ? 'empty' : null))
  return <main className="container py-5">
    <header className="d-flex justify-content-between align-items-center mb-4">
      <div><p className="text-primary fw-bold mb-1">✚ YouCare</p><h1>Live hospital queue</h1></div>
      <button className="btn btn-outline-primary" onClick={notice.toggle}>{notice.enabled ? 'Mute' : 'Enable sound'}</button>
    </header>
    {error && <p className="alert alert-danger" role="alert">{error}</p>}
    {lastUpdated && <p className="text-secondary">Updated {lastUpdated.toLocaleTimeString()}</p>}
    <div className="row g-4">
      <section className="col-md-6"><div className="staff-panel p-4">
        <h2 className="h5">Now serving</h2>
        <div aria-live="polite">{data?.nowServing.map(row => <div key={row.tokenNumber} className="mb-3"><strong className="display-4 text-primary">{row.tokenNumber}</strong><p>{row.roomNumber} · {row.department}</p></div>)}</div>
        {data?.nowServing.length === 0 && <p>No patient has been called.</p>}
      </div></section>
      <section className="col-md-6"><div className="staff-panel p-4">
        <h2 className="h5">Up next</h2>
        <ol className="list-group list-group-numbered">{data?.upNext.map(row => <li className="list-group-item" key={row.tokenNumber}>{row.tokenNumber} · {row.roomNumber}</li>)}</ol>
        {data?.upNext.length === 0 && <p>No patients waiting.</p>}
      </div></section>
    </div>
  </main>
}

const stages = {
  scheduled: 'Your appointment is scheduled.',
  waiting_opd: 'Please wait for your turn.',
  in_consultation: 'Please proceed to your assigned room.',
  waiting_diagnostics: 'Please proceed to diagnostic services.',
  results_ready: 'Your results are ready. Please return to your doctor.',
  pending_billing: 'Please proceed to billing.',
  discharged: 'Your visit is complete.',
  cancelled: 'Your appointment has been cancelled.',
}

export function Tracker() {
  const { trackingToken } = useParams()
  const path = '/track/' + encodeURIComponent(trackingToken)
  const { data, error, lastUpdated } = useLivePolling(async () => {
    const visit = await get(path)
    const reports = visit.hasDiagnostics && visit.paymentStatus === 'paid' ? await get(path + '/reports') : []
    return { ...visit, reports }
  })
  const notice = useNotification(data?.currentStage)
  return <main className="container py-5" style={{ maxWidth: '36rem' }}>
    <section className="staff-panel p-4">
      <p className="text-primary fw-bold">✚ YouCare</p>
      <h1 className="h3">Patient tracker</h1>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {data && <>
        <strong className="display-6 text-primary">{data.tokenNumber}</strong>
        <p>{data.doctorName} · {data.roomNumber}</p>
        {data.appointmentSlot && <p>{new Date(data.appointmentSlot).toLocaleString()}</p>}
        <p className={'alert ' + (notice.changed ? 'alert-success' : 'alert-info')} role="status">
          {data.currentStage === 'waiting_opd' && data.peopleAhead === 0 ? 'You are next in the queue.' : stages[data.currentStage]}
        </p>
        {['waiting_opd', 'results_ready'].includes(data.currentStage) && <p>{data.peopleAhead} ahead · Estimated wait {data.estimatedWaitingMinutes} minutes</p>}
        {data.estimatedWaitingMinutes !== null && <PredictionLabel result={data} />}{data.hasDiagnostics && data.paymentStatus !== 'paid' && <p>Pay bill to unlock diagnostic reports.</p>}
        {data.reports.map(report => <article key={report.testName}><h2 className="h6">{report.testName}</h2><p>{report.reportText}</p></article>)}
        <p className="small text-secondary">Updated {lastUpdated?.toLocaleTimeString()}</p>
        <button className="btn btn-outline-primary" onClick={notice.toggle}>{notice.enabled ? 'Mute' : 'Enable sound'}</button>
      </>}
    </section>
  </main>
}
