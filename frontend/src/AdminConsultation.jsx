import { useState } from 'react'
import useLivePolling from './hooks/useLivePolling'
import VisitQueue from './VisitQueue'

export default function AdminConsultation({ request }) {
  const [doctorId, setDoctorId] = useState('')
  const { data, error } = useLivePolling(() => request('/doctors'))
  const doctor = data?.find(row => row.id === doctorId)
  return <>
    <h1 className="h3">Consultation</h1>
    {error && <p role="alert" className="alert alert-danger">{error}</p>}
    <label className="form-label mb-3">Doctor
      <select className="form-select" value={doctorId} onChange={event => setDoctorId(event.target.value)}>
        <option value="">Select doctor</option>
        {data?.map(row => <option value={row.id} key={row.id}>{row.fullName} · {row.department}</option>)}
      </select>
    </label>
    {doctor && <VisitQueue request={request} doctor={doctor} key={doctor.id} />}
  </>
}

