import { useState } from 'react'
import useLivePolling from './hooks/useLivePolling'

export function Diagnostics({ request }) {
  const [revision, setRevision] = useState(0)
  const { data, error: pollingError } = useLivePolling(() => request('/diagnostics/worklist'), 4000, revision)
  const orders = data ?? []
  const [category, setCategory] = useState('pathology')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function update(id, body) {
    setBusy(true)
    setError('')
    try {
      await request('/diagnostics/' + id + '/status', { method: 'PATCH', body })
      setRevision(value => value + 1)
    } catch (error) { setError(error.message) } finally { setBusy(false) }
  }

  return <section className="staff-panel p-4">
    <h1 className="h3">Diagnostics</h1>
    {(error || pollingError) && <p className="alert alert-danger" role="alert">{error || pollingError}</p>}
    <select aria-label="Diagnostic department" className="form-select w-auto mb-3" value={category} onChange={event => setCategory(event.target.value)}>
      <option value="pathology">Pathology</option><option value="radiology">Radiology</option>
    </select>
    {orders.filter(order => order.category === category).map(order => <article className="border rounded p-3 mb-3" key={order.id}>
      <h2 className="h5">{order.testName}</h2>
      <p>{order.tokenNumber} · {order.patientName} · {order.doctorName} · {order.status.replaceAll('_', ' ')}</p>
      {order.status === 'completed' ? <p className="text-break">{order.reportText}</p> :
        order.category === 'pathology' && order.status === 'ordered' ?
          <button disabled={busy} className="btn btn-outline-primary" onClick={() => update(order.id, { status: 'sample_collected' })}>Collect sample</button> :
          <form onSubmit={event => {
            event.preventDefault()
            const reportText = new FormData(event.currentTarget).get('reportText')
            void update(order.id, { status: 'completed', reportText })
          }}>
            <label className="form-label w-100">Report<textarea name="reportText" required maxLength={12000} className="form-control" /></label>
            <button disabled={busy} className="btn btn-primary">Complete test</button>
          </form>}
    </article>)}
    {!orders.some(order => order.category === category) && <p>No orders in this worklist.</p>}
  </section>
}

function Charges({ invoice }) {
  return <ul className="list-group list-group-flush mb-3">{invoice.items.map((item, index) =>
    <li className="list-group-item d-flex justify-content-between" key={index}><span>{item.description}</span><span>PKR {Number(item.amount).toFixed(2)}</span></li>)}</ul>
}

export function Billing({ request }) {
  const [revision, setRevision] = useState(0)
  const { data, error: pollingError } = useLivePolling(() => request('/billing/pending'), 4000, revision)
  const [receipt, setReceipt] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const rows = (data ?? []).filter(row => row.id !== receipt?.id)

  async function pay(id, body) {
    setBusy(true)
    setError('')
    try {
      const paid = await request('/billing/' + id + '/pay', { method: 'PATCH', body })
      setRevision(value => value + 1)
      setReceipt(paid)
    } catch (error) { setError(error.message) } finally { setBusy(false) }
  }

  return <>
    <section className="staff-panel print-hide p-4">
      <h1 className="h3">Billing</h1>
      {(error || pollingError) && <p className="alert alert-danger" role="alert">{error || pollingError}</p>}
      {!rows.length && <p>No pending bills.</p>}
      {rows.map(row => <Payment key={row.id} row={row} busy={busy} pay={pay} />)}
    </section>
    {receipt && <Receipt visit={receipt} />}
  </>
}

export function Receipt({ visit }) {
  const { invoice, patient } = visit
  return <section className="staff-panel p-4 mt-3">
    <h2 className="h5">YouCare payment receipt · {invoice.invoiceNumber}</h2>
    <p>{patient.fullName} · {patient.mrnNumber} · {visit.tokenNumber}</p>
    <Charges invoice={invoice} />
    <p>Subtotal PKR {invoice.subtotal} · Discount PKR {invoice.discount} · Paid PKR {invoice.totalAmount}</p>
    <p>{invoice.paymentMethod} · {new Date(invoice.paidAt).toLocaleString()}</p>
    <button className="btn btn-outline-primary print-hide" onClick={() => window.print()}>Print receipt</button>
  </section>
}

function Payment({ row, pay, busy }) {
  const [discount, setDiscount] = useState('0')
  const [confirmation, setConfirmation] = useState(false)
  const { invoice } = row
  return <form className="border rounded p-3 mb-3" onSubmit={event => {
    event.preventDefault()
    const { paymentMethod } = Object.fromEntries(new FormData(event.currentTarget))
    if (confirmation) void pay(row.id, { discount: Number(discount), paymentMethod })
    else setConfirmation(true)
  }}>
    <h2 className="h5">{row.patient.fullName} · {row.tokenNumber}</h2>
    <p>{invoice.invoiceNumber} · Subtotal PKR {invoice.subtotal}</p>
    <Charges invoice={invoice} />
    <label className="form-label">Discount (PKR)<input className="form-control" type="number" required min="0" max={invoice.subtotal} step=".01" value={discount} onChange={event => { setDiscount(event.target.value); setConfirmation(false) }} /></label>
    <label className="form-label ms-2">Payment method<select name="paymentMethod" className="form-select" onChange={() => setConfirmation(false)}>
      <option value="cash">Cash</option><option value="card">Card</option><option value="online">Online</option>
    </select></label>
    <p>Total PKR {Math.max(0, Number(invoice.subtotal) - Number(discount)).toFixed(2)}</p>
    <button className="btn btn-primary" disabled={busy}>{confirmation ? 'Confirm payment and discharge' : 'Review payment'}</button>
    {confirmation && <button type="button" className="btn btn-link" onClick={() => setConfirmation(false)}>Cancel</button>}
  </form>
}

export function History({ request, role }) {
  const [matches, setMatches] = useState(null)
  const [selected, setSelected] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function search(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setReceipt(null)
    const query = new FormData(event.currentTarget).get('query').trim()
    try {
      const result = await request('/patients/' + encodeURIComponent(query) + '/history')
      setMatches(result)
      setSelected(result.length === 1 ? result[0].patient.id : '')
    } catch (error) { setError(error.message) } finally { setBusy(false) }
  }

  return <>
    <section className="staff-panel p-4 print-hide">
      <h1 className="h3">Patient service history</h1>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      <form onSubmit={search} className="mb-3">
        <label className="form-label">MRN or phone<input name="query" required maxLength={40} className="form-control" /></label>
        <button className="btn btn-primary ms-2" disabled={busy}>Search</button>
      </form>
      {matches?.length === 0 && <p>No matching patient history.</p>}
      {matches?.length > 1 && <select className="form-select mb-3" aria-label="Select patient" value={selected} onChange={event => { setSelected(event.target.value); setReceipt(null) }}>
        <option value="">Select patient</option>{matches.map(({ patient }) => <option key={patient.id} value={patient.id}>{patient.fullName} · {patient.mrnNumber}</option>)}
      </select>}
      {matches?.filter(({ patient }) => patient.id === selected).map(({ patient, visits }) => <div key={patient.id}>
        <h2 className="h5">{patient.fullName} · {patient.mrnNumber}</h2>
        {!visits.length && <p>No recorded visits.</p>}
        {visits.map(visit => <article className="border rounded p-3 mb-3" key={visit.id}>
          <strong>{visit.tokenNumber}</strong> · {visit.currentStage.replaceAll('_', ' ')} · {new Date(visit.createdAt).toLocaleDateString()}
          <p>{visit.doctor.fullName} · {visit.doctor.department}</p>
          {visit.appointmentSlot && <p>Appointment {new Date(visit.appointmentSlot).toLocaleString()}</p>}
          {visit.dischargedAt && <p>Discharged {new Date(visit.dischargedAt).toLocaleString()}</p>}
          {visit.clinicalNotes && <p>Clinical notes: {visit.clinicalNotes}</p>}
          {visit.prescription && <p>Prescription: {visit.prescription}</p>}
          {visit.diagnosticOrders?.map(order => <p key={order.id}>{order.testName} · {order.reportText ?? order.status}</p>)}
          {visit.invoice && <p>{visit.invoice.invoiceNumber} · PKR {visit.invoice.totalAmount} · {visit.invoice.paymentStatus}</p>}
          {visit.invoice?.paymentStatus === 'paid' && ['admin', 'billing_clerk'].includes(role) &&
            <button className="btn btn-outline-primary" onClick={() => request('/billing/' + visit.id + '/receipt').then(setReceipt).catch(error => setError(error.message))}>View receipt</button>}
        </article>)}
      </div>)}
    </section>
    {receipt && <Receipt visit={receipt} />}
  </>
}
