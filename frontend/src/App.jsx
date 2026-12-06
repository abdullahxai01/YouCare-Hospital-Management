import { useEffect, useState } from 'react'
import 'bootstrap/dist/css/bootstrap.min.css'
import './App.css'

const api = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const accounts = [
  ['admin', 'Admin'], ['reception', 'Reception'], ['doctor', 'Dr. Leslie'],
  ['cardio', 'Dr. Savannah'], ['lab', 'Lab Tech'], ['billing', 'Billing'],
]

async function request(path, options) {
  const response = await fetch(api + '/auth/' + path, options)
  const result = await response.json()
  if (!response.ok) throw new Error([result.message].flat().join(' '))
  return result
}

export default function App() {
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

  async function signIn(address, secret, demo = false) {
    setBusy(true)
    setError('')
    try {
      if (demo) await request('seed', { method: 'POST' })
      const result = await request('login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: address, password: secret }),
      })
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

  return <main className="container d-grid min-vh-100 align-items-center py-5">
    <section className="card p-4 p-md-5 mx-auto shadow-sm">
      <p className="text-primary fw-bold fs-4">✚ YouCare</p>
      <h1 className="h3">{user ? user.fullName : 'Staff sign in'}</h1>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {user ? <>
        <p>{user.department}</p>
        <button className="btn btn-outline-primary rounded-pill" onClick={logout}>Sign out</button>
      </> : <form onSubmit={event => { event.preventDefault(); void signIn(email, password) }}>
        <label className="form-label mt-3" htmlFor="email">Email</label>
        <input className="form-control" id="email" type="email" required value={email} onChange={event => setEmail(event.target.value)} />
        <label className="form-label mt-3" htmlFor="password">Password</label>
        <div className="input-group">
          <input className="form-control" id="password" required type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} />
          <button className="btn btn-outline-secondary" type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button>
        </div>
        <button className="btn btn-primary w-100 rounded-pill my-4" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {import.meta.env.DEV && <div className="d-flex gap-2 flex-wrap">
          {accounts.map(([name, label]) => <button key={name} type="button" disabled={busy} className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => signIn(name + '@mediflow.com', '123456', true)}>{label}</button>)}
        </div>}
      </form>}
    </section>
  </main>
}
