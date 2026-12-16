import { useEffect, useState } from 'react'

const empty = { fullName: '', email: '', password: '', role: 'doctor', department: '', roomNumber: '', consultationFee: '' }
const roles = { doctor: 'Doctor', receptionist: 'Receptionist', lab_tech: 'Lab technician', billing_clerk: 'Billing clerk' }

export default function StaffManagement({ request }) {
  const [staff, setStaff] = useState([])
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    request('/staff').then(setStaff).catch(error => setMessage({ error: true, text: error.message }))
  }, [request])

  function edit(member) {
    setEditing(member.id)
    setForm({ ...empty, ...member, department: member.department ?? '', roomNumber: member.roomNumber ?? '' })
    setMessage(null)
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      const { fullName, email, password, role, department, roomNumber, consultationFee } = form
      const body = { fullName, department }
      if (!editing) Object.assign(body, { email, password, role })
      if (role === 'doctor') Object.assign(body, { roomNumber, consultationFee: Number(consultationFee) })
      const saved = await request(editing ? '/staff/' + editing : '/staff/register', {
        method: editing ? 'PATCH' : 'POST',
        body,
      })
      setStaff(rows => [...rows.filter(row => row.id !== saved.id), saved].sort((a, b) => a.fullName.localeCompare(b.fullName)))
      setMessage({ text: editing ? 'Staff details updated.' : 'Staff account registered.' })
      setEditing(null)
      setForm(empty)
    } catch (error) {
      setMessage({ error: true, text: error.message })
    } finally {
      setBusy(false)
    }
  }

  function input(name, label, options = {}) {
    return <label className="form-label w-100">{label}
      <input className="form-control" required value={form[name]} {...options}
        onChange={event => setForm(current => ({ ...current, [name]: event.target.value }))} />
    </label>
  }

  return <div className="row g-4">
    <div className="col-lg-4">
      <section className="staff-panel p-4">
        <h2 className="h5">{editing ? 'Edit staff member' : 'Register staff member'}</h2>
        {message && <div role="status" className={'alert alert-' + (message.error ? 'danger' : 'success')}>{message.text}</div>}
        <form onSubmit={save}>
          <fieldset disabled={busy}>
            {input('fullName', 'Full name', { maxLength: 120 })}
            {!editing && <>
              {input('email', 'Email', { type: 'email' })}
              {input('password', 'Initial password', { type: 'password', minLength: 8, maxLength: 128 })}
              <label className="form-label w-100">Role
                <select className="form-select" value={form.role} onChange={event => setForm(current => ({ ...current, role: event.target.value }))}>
                  {Object.entries(roles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </>}
            {input('department', 'Department', { maxLength: 120 })}
            {form.role === 'doctor' && <>
              {input('roomNumber', 'Room', { maxLength: 80 })}
              {input('consultationFee', 'Consultation fee (PKR)', { type: 'number', min: 0, max: 9999999999.99, step: 0.01 })}
            </>}
            <button className="btn btn-primary rounded-pill">{busy ? 'Saving…' : editing ? 'Save changes' : 'Register'}</button>
            {editing && <button type="button" className="btn btn-link" onClick={() => { setEditing(null); setForm(empty) }}>Cancel</button>}
          </fieldset>
        </form>
      </section>
    </div>
    <div className="col-lg-8">
      <section className="staff-panel p-4">
        <h2 className="h5">Staff directory</h2>
        <div className="table-responsive"><table className="table align-middle">
          <thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Room</th><th>Duty status</th><th>Fee</th><th>Actions</th></tr></thead>
          <tbody>{staff.map(member => <tr key={member.id}>
            <td>{member.fullName}<br /><small>{member.email}</small></td><td>{roles[member.role] ?? 'Admin'}</td>
            <td>{member.department}</td><td>{member.roomNumber}</td><td>{member.dutyStatus.replaceAll('_', ' ')}</td>
            <td>{member.role === 'doctor' ? member.consultationFee : '—'}</td>
            <td><button type="button" className="btn btn-sm btn-outline-primary" disabled={busy} onClick={() => edit(member)}>Edit</button></td>
          </tr>)}</tbody>
        </table></div>
      </section>
    </div>
  </div>
}
