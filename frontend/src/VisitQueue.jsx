import { useDispatch, useSelector } from 'react-redux'
import { queueLoading, queueSuccess, queueError } from './queueActions'
import { emptyQueue } from './queueReducer'
import useLivePolling from './hooks/useLivePolling'
import PredictionLabel from './PredictionLabel'
import { useCallback, useEffect, useRef, useState } from 'react'

export default function VisitQueue({ request, doctor, reception = false, revision = 0 }) {
  const scope = doctor?.id ?? 'reception'
  const dispatch = useDispatch()
  const { patients: visits, lastUpdated } = useSelector(state => state.scope === scope ? state : emptyQueue)
  const inFlight = useRef(null)
  const [appointments, setAppointments] = useState([])
  const [filters, setFilters] = useState({ doctorId: '', date: '', status: 'scheduled' })
  const appointmentRequest = useRef(0)
  const [doctors, setDoctors] = useState([])
  const [duty, setDuty] = useState(doctor?.dutyStatus)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [editing, setEditing] = useState(null)
  const [catalog, setCatalog] = useState([])
  const doctorMode = Boolean(doctor)
  useEffect(() => {
    setDuty(doctor?.dutyStatus)
  }, [doctor?.dutyStatus])
  useEffect(() => {
    if (doctorMode) request('/diagnostics/catalog').then(setCatalog).catch(error => setError(error.message))
  }, [doctorMode, request])

  const refresh = useCallback(async () => {
    const requestId = ++appointmentRequest.current
    if (!inFlight.current) {
      dispatch(queueLoading(scope))
      inFlight.current = request('/visits/queue').then(queue => dispatch(queueSuccess(scope, doctorMode ? queue.filter(visit => visit.doctor.id === scope) : queue)))
        .catch(error => { dispatch(queueError(scope, error.message)); throw error })
        .finally(() => { inFlight.current = null })
    }
    await inFlight.current
    if (reception) {
      const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
      const rows = await request('/visits/appointments?' + query)
      if (requestId === appointmentRequest.current) setAppointments(rows)
    }
  }, [request, reception, filters, scope, dispatch, doctorMode])
  const polling = useLivePolling(refresh, 4000, refresh, revision)

  useEffect(() => {
    if (reception) request('/doctors').then(setDoctors).catch(error => setError(error.message))
  }, [request, reception])

  async function action(path, options) {
    setPending(true)
    setError('')
    try {
      const result = await request(path, options)
      if (path.endsWith('/duty')) setDuty(result.dutyStatus)
      setEditing(null)
      await refresh()
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  const patch = (visit, operation, body) => action('/visits/' + visit.id + '/' + operation, { method: 'PATCH', body })
  const eligible = visit => ['waiting_opd', 'results_ready'].includes(visit.currentStage)

  return <section className="staff-panel p-4">
    <h2 className="h5">Live patient queue</h2>
    {(error || polling.error) && <div role="alert" className="alert alert-danger">{error || polling.error}</div>}{lastUpdated && <p className="small text-secondary">Updated {new Date(lastUpdated).toLocaleTimeString()}</p>}
    {doctor && <div className="d-flex gap-2 mb-3">
      <select aria-label="Duty status" className="form-select w-auto" value={duty} disabled={pending}
        onChange={event => action('/doctors/' + doctor.id + '/duty', { method: 'PATCH', body: { dutyStatus: event.target.value } })}>
        <option value="on_duty">On duty</option><option value="on_break">On break</option><option value="off_duty">Off duty</option>
      </select>
      <button className="btn btn-primary rounded-pill" disabled={pending || duty !== 'on_duty' || !visits.some(eligible) || visits.some(visit => visit.currentStage === 'in_consultation')}
        onClick={() => action('/doctors/' + doctor.id + '/call-next', { method: 'POST' })}>Call next</button>
    </div>}
    {doctor && visits.filter(visit => visit.currentStage === 'in_consultation').map(visit =>
      <form key={visit.id} className="border rounded p-3 mb-3" onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const fields = { clinicalNotes: data.get('clinicalNotes'), prescription: data.get('prescription') }
        if (event.nativeEvent.submitter?.value === 'diagnostics') {
          const testIds = data.getAll('testId')
          if (!testIds.length) return setError('Select at least one diagnostic test.')
          void action('/diagnostics/order/' + visit.id, { method: 'POST', body: { ...fields, testIds } })
        } else void patch(visit, 'discharge', fields)
      }}>
        <h3 className="h6">Consultation · {visit.tokenNumber} · {visit.patient.fullName}</h3>
        <label className="form-label w-100">Clinical notes<textarea name="clinicalNotes" className="form-control" required maxLength={12000} defaultValue={visit.clinicalNotes ?? ''} /></label>
        <label className="form-label w-100">Prescription<textarea name="prescription" className="form-control" maxLength={12000} defaultValue={visit.prescription ?? ''} /></label>
        {visit.diagnosticOrders?.map(order => <p key={order.id}>{order.testName} · {order.reportText ?? order.status}</p>)}
        <fieldset className="mb-3">
          <legend className="h6">Diagnostic tests</legend>
          {catalog.filter(test => !visit.diagnosticOrders?.some(order => order.testName === test.testName)).map(test =>
            <label className="form-check" key={test.id}>
              <input className="form-check-input" type="checkbox" name="testId" value={test.id} />{test.testName} · PKR {test.price}
            </label>
          )}
        </fieldset>
        <button className="btn btn-primary" disabled={pending}>Send to billing</button>
        <button className="btn btn-outline-primary ms-2" value="diagnostics" disabled={pending}>Order selected tests</button>
      </form>
    )}
    <ul className="list-group list-group-flush">
      {visits.filter(visit => visit.currentStage !== 'scheduled').map(visit =>
        <li key={visit.id} className="list-group-item">
          <strong>{visit.tokenNumber}</strong> · {visit.patient.fullName} · {visit.currentStage.replaceAll('_', ' ')}
          {visit.prediction && <><span className="ms-2">Estimated wait {visit.prediction.predictedWaitingMinutes} min</span><PredictionLabel result={visit.prediction} /></>}{doctor && eligible(visit) && <button className="btn btn-sm btn-outline-primary ms-2" disabled={pending || duty !== 'on_duty' || visits.some(row => row.currentStage === 'in_consultation')} onClick={() => patch(visit, 'call')}>Call</button>}
          {reception && visit.currentStage === 'waiting_opd' && <button className="btn btn-sm btn-outline-danger ms-2" disabled={pending} onClick={() => patch(visit, 'cancel')}>Cancel</button>}
        </li>
      )}
      {!visits.some(visit => visit.currentStage !== 'scheduled') && <li className="list-group-item">No active visits.</li>}
    </ul>
    {reception && <>
      <h2 className="h5 mt-4">Appointments</h2>
      <div className="d-flex flex-wrap gap-2 mb-2">
        <select aria-label="Filter by doctor" className="form-select w-auto" value={filters.doctorId} onChange={event => setFilters(previous => ({ ...previous, doctorId: event.target.value }))}>
          <option value="">All doctors</option>{doctors.map(row => <option key={row.id} value={row.id}>{row.fullName}</option>)}
        </select>
        <input aria-label="Filter by date" className="form-control w-auto" type="date" value={filters.date} onChange={event => setFilters(previous => ({ ...previous, date: event.target.value }))} />
        <select aria-label="Filter by status" className="form-select w-auto" value={filters.status} onChange={event => setFilters(previous => ({ ...previous, status: event.target.value }))}>
          <option value="scheduled">Scheduled</option><option value="waiting_opd">Arrived</option><option value="cancelled">Cancelled</option><option value="in_consultation">In consultation</option><option value="waiting_diagnostics">Waiting diagnostics</option><option value="results_ready">Results ready</option><option value="pending_billing">Pending billing</option><option value="discharged">Discharged</option>
        </select>
      </div>
      <ul className="list-group list-group-flush">
        {appointments.map(visit => <li key={visit.id} className="list-group-item">
          <div>{visit.tokenNumber} · {visit.patient.fullName} · {visit.patient.mrnNumber}</div>
          <small>{visit.doctor.fullName} · {new Date(visit.appointmentSlot).toLocaleString()}</small>
          {visit.currentStage === 'scheduled' && <div className="d-flex flex-wrap gap-2 mt-2">
            <button className="btn btn-sm btn-outline-primary" disabled={pending} onClick={() => patch(visit, 'activate')}>Confirm arrival</button>
            <button className="btn btn-sm btn-outline-primary" disabled={pending} onClick={() => setEditing(visit.id)}>Reschedule</button>
            <button className="btn btn-sm btn-outline-danger" disabled={pending} onClick={() => patch(visit, 'cancel')}>Cancel</button>
          </div>}
          {editing === visit.id && <form className="d-flex gap-2 mt-2" onSubmit={event => {
            event.preventDefault()
            const slot = new FormData(event.currentTarget).get('slot')
            void patch(visit, 'reschedule', { appointmentSlot: new Date(slot).toISOString() })
          }}>
            <input aria-label="New appointment time" type="datetime-local" name="slot" required className="form-control" />
            <button className="btn btn-primary" disabled={pending}>Save</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)}>Close</button>
          </form>}
        </li>)}
        {!appointments.length && <li className="list-group-item">No matching appointments.</li>}
      </ul>
    </>}
  </section>
}
