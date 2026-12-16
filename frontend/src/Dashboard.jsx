import { useState } from 'react'
import PredictionLabel from './PredictionLabel'
import { Link } from 'react-router-dom'
import useLivePolling from './hooks/useLivePolling'

function Card({ title, children, featured, layout = '' }) {
  return <div className={'dashboard-cell ' + layout}><section className={'staff-panel h-100 p-4 ' + (featured ? 'dashboard-feature text-white' : '')}>
    <h2 className="h5">{title}</h2>{children}
  </section></div>
}

const stages = [
  ['waiting', 'Waiting for OPD', '#2563eb'],
  ['consultation', 'In consultation', '#408ff1'],
  ['diagnostics', 'Diagnostics', '#71b4fa'],
  ['ready', 'Results ready', '#174997'],
  ['billing', 'Pending billing', '#a7c8fb'],
]


function QueueWheel({ departments }) {
  const [department, setDepartment] = useState('')
  const rows = department ? departments.filter(row => row.department === department) : departments
  const counts = stages.map(([key]) => rows.reduce((sum, row) => sum + row[key], 0))
  const total = counts.reduce((sum, count) => sum + count, 0)
  let position = 0
  const segments = stages.flatMap(([, , color], index) => {
    if (!counts[index]) return []
    const start = position
    position += 100 * counts[index] / total
    return [`${color} ${start}% ${Math.min(position, 100)}%`]
  })

  return <>
    <select aria-label="Queue flow department" className="form-select queue-department" value={department} onChange={event => setDepartment(event.target.value)}>
      <option value="">All departments</option>
      {departments.map(row => <option key={row.department}>{row.department}</option>)}
    </select>
    <div className="queue-flow">
      <div className="queue-wheel" style={{ background: total ? `conic-gradient(${segments.join(', ')})` : '#e5eefb' }}
        role="img" aria-label={`${total} active visits. ${stages.map(([, label], index) => `${label}: ${counts[index]}`).join(', ')}`}>
        <div className="queue-wheel-center"><strong>{total}</strong><span>Active visits</span></div>
      </div>
      <ul className="queue-legend">
        {stages.map(([key, label, color], index) => <li key={key}>
          <i style={{ background: color }} aria-hidden="true" /><span>{label}</span>
          <strong>{counts[index]}</strong><small>{total ? Math.round(counts[index] * 100 / total) : 0}%</small>
        </li>)}
      </ul>
    </div>
    {!total && <p className="text-secondary mb-0">No active visits in this view.</p>}
  </>
}

export default function Dashboard({ request, user }) {
  const [department, setDepartment] = useState('Overall')
  const { data, error, lastUpdated } = useLivePolling(async () => {
    const [stats, forecast] = await Promise.all([request('/analytics'), request('/predictions/demand')])
    return { ...stats, forecast }
  }, 4000)
  const forecast = data?.forecast.filter(row => row.department === department) ?? []

  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'
  return <>
    <div className="dashboard-hero d-flex flex-wrap gap-3 justify-content-between align-items-center mb-4">
      <div><h1 className="display-6 fw-bold">{greeting}, {user.fullName.split(' ')[0]}</h1><p>{new Date().toLocaleDateString()} {lastUpdated && '· Updated ' + lastUpdated.toLocaleTimeString()}</p></div>
      <div className="d-flex gap-2"><Link className="btn btn-primary rounded-pill" to="/queue">Check new</Link><Link className="btn btn-outline-primary rounded-pill" to="/staff">Manage staff</Link></div>
    </div>
    {error && <p className="alert alert-danger" role="alert">{error}</p>}
    {data && <>
      <dl className="dashboard-kpis">
        <div><dt>Active queue</dt><dd>{data.activeQueue}</dd></div>
        <div><dt>Average wait</dt><dd>{data.avgWaitMins ?? '—'}{data.avgWaitMins !== null && <small> min</small>}</dd></div>
        <div><dt>Pending diagnostics</dt><dd>{data.pendingDiagnostics}</dd></div>
        <div><dt>Discharged today</dt><dd>{data.dischargedToday}</dd></div>
      </dl>
      <div className="dashboard-grid">
      <Card title="Queue flow status" layout="dashboard-wheel"><QueueWheel departments={data.departmentWiseFlow} /></Card>
      <Card title="Queue & wait trend"><div className="dashboard-metric">{data.activeQueue}</div><p className="text-secondary">Patients waiting</p><p>Average wait: {data.avgWaitMins === null ? 'No recorded waits' : data.avgWaitMins + ' min'}</p></Card>
      <Card title="Flow advisory" featured><div className="dashboard-metric">{data.onDutyDoctors.length}</div><p>Doctors on duty</p><p>{data.scheduledAppointments} scheduled appointments</p><p>{data.dischargedToday} discharged today</p></Card>
      <Card title="Service flow trend">
        {data.dailyPatientCounts.map(row => <div key={row.day} className="mb-2">
          <div className="d-flex justify-content-between small"><span>{row.day}</span><span>{row.patientCount}</span></div>
          <div className="progress" aria-hidden="true"><div className="progress-bar" style={{ width: (100 * row.patientCount / Math.max(1, ...data.dailyPatientCounts.map(item => item.patientCount))) + '%' }} /></div>
        </div>)}
      </Card>
      <Card title="Active priority patient">{data.activePriorityPatient ? <>
        <p>{data.activePriorityPatient.tokenNumber} · {data.activePriorityPatient.mrnNumber}</p>
        <p>{data.activePriorityPatient.doctorName} · {data.activePriorityPatient.roomNumber}</p>
        <Link to={'/track/' + data.activePriorityPatient.trackingToken}>Patient tracking link</Link>
      </> : <p>No waiting patients.</p>}</Card>
      <Card title="Seven-day service demand" layout="dashboard-demand">
        <select aria-label="Forecast department" className="form-select mb-3" value={department} onChange={event => setDepartment(event.target.value)}>
          {[...new Set(data.forecast.map(row => row.department))].map(name => <option key={name}>{name}</option>)}
        </select>
        {forecast.some(row => row.predictedPatients !== null) ? <div className="forecast-chart">
          {forecast.map(row => <div key={row.date} className="forecast-day" title={row.date + ' · ' + row.alert}>
            <span>{row.predictedPatients}</span>
            <div className="forecast-bar" style={{ height: (100 * row.predictedPatients / Math.max(1, ...forecast.map(item => item.predictedPatients))) + '%' }} />
            <small>{row.date.slice(5)}</small>
          </div>)}
        </div> : <p>Insufficient historical data for this department.</p>}
        {forecast[0] && <>
          <p className="small mb-1">Peak hours: {forecast[0].peakHours.join(', ') || 'Unavailable'} · Daily capacity: {forecast[0].capacity}</p>
          <p className="small mb-1">{[...new Set(forecast.map(row => row.alert))].join(' · ')}</p>
          <PredictionLabel result={forecast[0]} />
        </>}
      </Card>
      <Card title="Doctors on duty">
        {data.onDutyDoctors.map(doctor => <div className="doctor-row" key={doctor.id}><span className="doctor-avatar" aria-hidden="true">{doctor.fullName.split(' ').slice(-2).map(part => part[0]).join('')}</span><div><strong>{doctor.fullName}</strong><small>{doctor.roomNumber}</small></div></div>)}
        {!data.onDutyDoctors.length && <p>No doctors on duty.</p>}
      </Card>
      </div>
    </>}
  </>
}
