import AdminConsultation from './AdminConsultation'
import { AuthContext, useAuth } from './AuthContext'
import Dashboard from './Dashboard.jsx'
import { Display, Tracker } from './PublicViews.jsx'
import { Billing, Diagnostics, History } from './Workflow.jsx'
import VisitQueue from './VisitQueue.jsx'
import { BrowserRouter, NavLink, useLocation, Navigate, Route, Routes } from 'react-router-dom'
import Reception from './Reception.jsx'
import StaffManagement from './StaffManagement.jsx'
import { useEffect, useState } from 'react'
import 'bootstrap/dist/css/bootstrap.min.css'
import './App.css'

const api = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const signInRoles = [
  ['admin', 'Administrator', 'Staff and hospital operations', 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'],
  ['doctor', 'Doctor', 'Patient consultations', 'M4 12h4l3-6 3 12 3-6h3'],
  ['receptionist', 'Reception', 'Check-in and appointments', 'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16'],
  ['lab_tech', 'Lab technician', 'Diagnostic orders and results', 'M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8'],
  ['billing_clerk', 'Billing', 'Invoices and payments', 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6'],
]

async function request(path, options) {
  const response = await fetch(api + '/auth/' + path, options)
  const result = await response.json()
  if (!response.ok) throw new Error([result.message].flat().join(' '))
  return result
}

function SessionApp() {
  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [user, setUser] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (token) request('me', { headers: { Authorization: 'Bearer ' + token } })
      .then(setUser).catch(() => localStorage.removeItem('access_token'))
  }, [])

  async function signIn(address, secret) {
    setBusy(true)
    setError('')
    try {
      const result = await request('login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: address, password: secret }),
      })
      if (result.user.role !== role) {
        await request('logout', { method: 'POST', headers: { Authorization: 'Bearer ' + result.access_token } })
        throw new Error('This account belongs to a different staff role. Choose the role assigned to your account.')
      }
      localStorage.setItem('access_token', result.access_token)
      setUser(result.user)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    const token = localStorage.getItem('access_token')
    try {
      await request('logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token } })
    } catch (failure) {
      setError(failure.message)
    } finally {
      localStorage.removeItem('access_token')
      setUser(null)
    }
  }

  if (user) return <AuthContext.Provider value={{ user, logout }}><Portal /></AuthContext.Provider>
  return <main className="login-shell"><aside className="login-imagery"><div className="login-bubbles" aria-hidden="true"><span /><span /><span /><span /></div><div className="login-orbit" aria-hidden="true"><div className="login-tile"><span>✚</span></div></div><div className="login-intro"><h2>One workspace for patient care.</h2><p>Manage appointments, consultations, diagnostics and billing with YouCare.</p></div></aside>
    <section className="card login-card">
      <p className="login-brand"><span aria-hidden="true">✚</span> YouCare</p>
      <h1>{role ? 'Staff sign in' : 'Choose your role'}</h1>
      <p className="text-secondary mb-4">{role ? 'Sign in as ' + signInRoles.find(([value]) => value === role)[1] + '.' : 'How would you like to enter YouCare?'}</p>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {!role ? <div className="role-grid" role="group" aria-label="Staff roles">
        {signInRoles.map(([value, label, description, icon]) => <button key={value} type="button" className="role-card" onClick={() => { setError(''); setRole(value) }}>
          <span className="role-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg></span>
          <span className="role-card-copy"><strong>{label}</strong><small>{description}</small></span>
          <svg className="role-card-arrow" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>
        </button>)}
      </div> : <form onSubmit={event => { event.preventDefault(); void signIn(email, password) }}>
        <label className="form-label mt-3" htmlFor="email">Email</label>
        <input className="form-control" id="email" type="email" required value={email} onChange={event => setEmail(event.target.value)} />
        <label className="form-label mt-3" htmlFor="password">Password</label>
        <div className="input-group">
          <input className="form-control" id="password" required type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} />
          <button className="btn btn-outline-secondary" type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button>
        </div>
        <button className="btn btn-primary w-100 rounded-pill my-4" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <button className="change-role" type="button" disabled={busy} onClick={() => { setRole(''); setPassword(''); setShowPassword(false); setError('') }}>
          <span aria-hidden="true">←</span> Change role
        </button>
      </form>}
    </section>
  </main>
}

const homes = { admin: '/', receptionist: '/queue', doctor: '/consultation', lab_tech: '/diagnostics', billing_clerk: '/billing' }
const titles = { '/': 'Dashboard', '/queue': 'Patient Queue', '/consultation': 'Consultation', '/diagnostics': 'Diagnostics', '/billing': 'Billing' }

async function staffRequest(path, { method = 'GET', body } = {}) {
  const response = await fetch(api + path, {
    method,
    headers: { Authorization: 'Bearer ' + localStorage.getItem('access_token'), 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (response.status === 401) {
    localStorage.removeItem('access_token')
    window.location.assign('/login')
    throw new Error('Session expired')
  }
  const result = await response.json()
  if (!response.ok) throw new Error([result.message].flat().join(' '))
  return result
}

function Portal() {
  const { user, logout } = useAuth()
  const home = homes[user.role]
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const links = {
    admin: ['/', '/queue', '/consultation', '/diagnostics', '/billing', '/history', '/staff'],
    receptionist: ['/queue', '/history'],
    doctor: ['/consultation', '/history'],
    lab_tech: ['/diagnostics'],
    billing_clerk: ['/billing', '/history'],
  }[user.role] ?? []
  return <>
    <header className="print-hide portal-header">
      <NavLink className="portal-brand" to={home}><span aria-hidden="true">✚</span> YouCare</NavLink>
      <span className="badge text-bg-light">{user.role.replaceAll('_', ' ').toUpperCase()}</span>
      <nav className="nav nav-pills portal-nav" aria-label="Staff navigation">
        {links.map(path => <NavLink className="nav-link rounded-pill" end key={path} to={path}>{titles[path] ?? (path === '/history' ? 'Reports' : 'Staff')}</NavLink>)}
      </nav>
      <NavLink className="btn btn-outline-primary rounded-pill ms-auto" to="/display">Live TV Board</NavLink>
      <span className="portal-user"><span aria-hidden="true">{user.fullName.split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('')}</span>{user.fullName}</span>
      <button className="btn btn-outline-primary rounded-pill" onClick={logout}>Sign out</button>
    </header>
    <main className="container portal-main">
      <Routes>
        {links.includes('/') && <Route path="/" element={<Dashboard request={staffRequest} user={user} />} />}
        {links.includes('/queue') && <Route path="/queue" element={<Reception request={staffRequest} canManageStaff={user.role === 'admin'} />} />}
        {links.includes('/consultation') && <Route path="/consultation" element={user.role === "admin" ? <AdminConsultation request={staffRequest} /> : <VisitQueue request={staffRequest} doctor={user} />} />}
        {links.includes('/diagnostics') && <Route path="/diagnostics" element={<Diagnostics request={staffRequest} />} />}
        {links.includes('/billing') && <Route path="/billing" element={<Billing request={staffRequest} />} />}
        {links.includes('/history') && <Route path="/history" element={<History request={staffRequest} role={user.role} />} />}
        {user.role === 'admin' && <Route path="/staff" element={<>
          <h1 className="h3 mb-4">Staff management</h1>
          <StaffManagement request={staffRequest} />
        </>} />}
        <Route path="*" element={<Navigate replace to={home} />} />
      </Routes>
    </main>
  </>
}

export default function App() {
  return <BrowserRouter><Routes><Route path="/display" element={<Display />} /><Route path="/track/:trackingToken" element={<Tracker />} /><Route path="*" element={<SessionApp />} /></Routes></BrowserRouter>
}

