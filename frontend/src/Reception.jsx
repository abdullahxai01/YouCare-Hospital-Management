import VisitQueue from './VisitQueue.jsx'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLivePolling from './hooks/useLivePolling'

export default function Reception({ request, canManageStaff }) {
  const { data: doctorList, error: doctorError } = useLivePolling(() => request('/doctors'))
  const doctors = doctorList ?? []
  const hasAvailableDoctor = doctors.some(doctor => doctor.dutyStatus !== 'off_duty')
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState(null)
  const [patient, setPatient] = useState(null)
  const [priority, setPriority] = useState('walk_in')
  const [token, setToken] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function execute(action) {
    setBusy(true)
    setError('')
    try { await action() } catch (error) { setError(error.message) } finally { setBusy(false) }
  }

  function search(event) {
    event.preventDefault()
    setMatches(null)
    void execute(async () => setMatches(await request('/patients/search?query=' + encodeURIComponent(query.trim()))))
  }

  function submit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    const body = { doctorId: fields.doctorId, priority }
    if (patient) body.patientId = patient.id
    else Object.assign(body, { fullName: fields.fullName, age: Number(fields.age), gender: fields.gender, phone: fields.phone })
    if (priority === 'appointment') body.appointmentSlot = new Date(fields.slot).toISOString()
    void execute(async () => setToken(await request('/visits/checkin', { method: 'POST', body })))
  }

  const trackingUrl = token && new URL('/track/' + token.trackingToken, import.meta.env.VITE_TRACKING_URL ?? window.location.origin).href
  return <>
    <h1 className="h3 print-hide">Patient queue</h1>
    {error && <div className="alert alert-danger print-hide" role="alert">{error}</div>}
    <div className="row g-4">
      <div className="col-lg-6 print-hide">
        <section className="staff-panel p-4">
          <h2 className="h5">Patient check-in</h2>
          <form onSubmit={search} className="mb-3">
            <label htmlFor="patient-search" className="form-label">Find by MRN or phone</label>
            <div className="input-group">
              <input id="patient-search" className="form-control" required maxLength={40} value={query} onChange={event => setQuery(event.target.value)} />
              <button className="btn btn-outline-primary" disabled={busy}>Search</button>
            </div>
          </form>
          {matches?.length === 0 && <p role="status">No patients matched.</p>}
          {!!matches?.length && <ul className="list-group mb-3">{matches.map(row =>
            <li key={row.id} className="list-group-item d-flex justify-content-between align-items-center gap-2">
              <span>{row.fullName} · {row.mrnNumber}</span>
              <button className="btn btn-sm btn-outline-primary" disabled={busy} onClick={() => setPatient(row)}>Select</button>
            </li>
          )}</ul>}
          <form onSubmit={submit}>
            {patient ? <div className="alert alert-info d-flex justify-content-between align-items-center gap-2">
              <span>{patient.fullName} · {patient.mrnNumber}</span>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setPatient(null)}>Register new patient</button>
            </div> : <>
              <label className="form-label w-100">Patient name<input name="fullName" className="form-control" required maxLength={120} /></label>
              <label className="form-label w-100">Age<input name="age" className="form-control" required type="number" min={0} max={130} /></label>
              <label className="form-label w-100">Gender<select name="gender" required className="form-select" defaultValue="">
                <option value="" disabled>Select gender</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
              </select></label>
              <label className="form-label w-100">Phone<input name="phone" className="form-control" type="tel" required pattern="[+]?[0-9]{7,15}" /></label>
            </>}
            <label className="form-label w-100">Doctor<select name="doctorId" className="form-select" required defaultValue="">
              <option value="" disabled>Select doctor</option>
              {doctors.map(doctor => <option key={doctor.id} value={doctor.id} disabled={doctor.dutyStatus === 'off_duty'}>{doctor.fullName} · {doctor.department} · {doctor.dutyStatus.replaceAll('_', ' ')}</option>)}
            </select></label>
            <label className="form-label w-100">Visit type<select className="form-select" value={priority} onChange={event => setPriority(event.target.value)}>
              <option value="walk_in">Walk-in</option><option value="priority">Priority</option><option value="emergency">Emergency</option><option value="appointment">Appointment</option>
            </select></label>
            {priority === 'appointment' && <label className="form-label w-100">Appointment time<input name="slot" type="datetime-local" className="form-control" required /></label>}
            <button className="btn btn-primary rounded-pill" disabled={busy || !hasAvailableDoctor || Boolean(doctorError)}>{priority === 'appointment' ? 'Book appointment' : 'Generate token'}</button>
            {(doctorError || !hasAvailableDoctor) && <p className="small text-secondary mt-2 mb-0" role="status">
              {doctorError ? 'Could not load doctors. The list will retry automatically.' :
                !doctorList ? 'Loading doctors…' :
                doctors.length ? 'All doctors are off duty. A doctor must update their duty status before check-in.' :
                canManageStaff ? <>Register a doctor under <Link to="/staff">Staff</Link> before checking in a patient.</> :
                'No doctors are registered. Ask your administrator to add a doctor under Staff.'}
            </p>}
          </form>
        </section>
      </div>
      <div className="col-lg-6 print-hide"><VisitQueue request={request} reception revision={token?.id} /></div>
      {token && <div className="col-lg-6">
        <section className="staff-panel p-4 print-token" aria-live="polite">
          <p className="fw-bold text-primary">YouCare patient token</p>
          <h2>{token.tokenNumber}</h2>
          <p>{token.patient.fullName} · {token.patient.mrnNumber}</p>
          <p>{token.doctor.fullName} · {token.doctor.roomNumber}</p>
          <p>Consultation fee: PKR {token.invoice.subtotal}</p>
          <p>Registered {new Date(token.createdAt).toLocaleString()}</p>
          {token.appointmentSlot && <p>Appointment {new Date(token.appointmentSlot).toLocaleString()}</p>}
          <p className="text-break">Private tracking link<br /><a href={trackingUrl}>{trackingUrl}</a></p>
          <button className="btn btn-outline-primary rounded-pill print-hide" onClick={() => window.print()}>Print token</button>
        </section>
      </div>}
    </div>
  </>
}
