
import { useEffect, useState } from 'react'
import './App.css'

import Assets from './Assets'
import Alerts from './Alerts'
import Threats from './Threats'
import Dashboard from './Dashboard'
import Reports from './Reports'

const API = 'http://127.0.0.1:8000'

type Page =
  | 'dashboard'
  | 'threats'
  | 'alerts'
  | 'assets'
  | 'reports'

type User = {
  id: number
  username: string
  email: string
  role: string
}

const menu: { id: Page; icon: string; label: string }[] = [
  { id: 'dashboard', icon: '◫', label: 'Dashboard' },
  { id: 'threats', icon: '◈', label: 'Menaces' },
  { id: 'alerts', icon: '⚠', label: 'Alertes' },
  { id: 'assets', icon: '▣', label: 'Actifs' },
  { id: 'reports', icon: '▤', label: 'Rapports' },
]

const pageTitles: Record<Page, string> = {
  dashboard: 'Centre de sécurité',
  threats: 'Gestion des menaces',
  alerts: 'Centre des alertes',
  assets: 'Gestion des actifs',
  reports: 'Rapports de sécurité',
}

function App() {
  const [activePage, setActivePage] = useState<Page>('dashboard')
  const [user, setUser] = useState<User | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('cybersentinel_token')

    if (!token) {
      setChecking(false)
      return
    }

    fetch(`${API}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Session expirée')
        }
        return response.json()
      })
      .then((data: User) => {
        setUser(data)
      })
      .catch(() => {
        localStorage.removeItem('cybersentinel_token')
        setUser(null)
      })
      .finally(() => {
        setChecking(false)
      })
  }, [])

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Identifiants incorrects')
      }

      localStorage.setItem('cybersentinel_token', data.access_token)

      const profileResponse = await fetch(`${API}/auth/me`, {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      })

      if (!profileResponse.ok) {
        throw new Error('Impossible de récupérer le profil utilisateur')
      }

      const profile: User = await profileResponse.json()
      setUser(profile)
      setPassword('')
      setActivePage('dashboard')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erreur de connexion au serveur'
      )
      localStorage.removeItem('cybersentinel_token')
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem('cybersentinel_token')
    setUser(null)
    setUsername('')
    setPassword('')
    setActivePage('dashboard')
  }

  if (checking) {
    return (
      <div style={loginPageStyle}>
        <div style={loginCardStyle}>
          <h2 style={{ color: '#38bdf8' }}>◈ CyberSentinel</h2>
          Vérification de la session...
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div style={loginPageStyle}>
        <form onSubmit={handleLogin} style={loginCardStyle}>
          <div style={{ fontSize: 42, color: '#38bdf8' }}>◈</div>

       <h1 style={{
  fontSize: 42,
  lineHeight: 1.2,
  margin: '12px 0 8px',
}}>
  CyberSentinel
</h1>

<p style={{
  color: '#94a3b8',
  margin: 0,
  lineHeight: 1.5,
  fontSize: 13,
}}>
  ADVANCED SECURITY MONITORING PLATFORM
</p>

          <div style={{ marginTop: 35, textAlign: 'left' }}>
            <label style={labelStyle}>
              Nom d'utilisateur
            </label>

            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Entrez votre identifiant"
              autoComplete="username"
              required
              style={inputStyle}
            />
          </div>

          <div style={{ marginTop: 20, textAlign: 'left' }}>
            <label style={labelStyle}>
              Mot de passe
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Entrez votre mot de passe"
              autoComplete="current-password"
              required
              style={inputStyle}
            />
          </div>

          {error && (
            <div style={errorStyle}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...loginButtonStyle,
              opacity: loading ? 0.6 : 1,
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            {loading ? 'Connexion en cours...' : 'SE CONNECTER'}
          </button>

          <p style={{
            color: '#64748b',
            fontSize: 11,
            marginTop: 30,
          }}>
            © 2026 CyberSentinel · Secure Access
          </p>
        </form>
      </div>
    )
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div>
          <h2>◈ CyberSentinel</h2>
          <p>SECURITY PLATFORM</p>
        </div>

        <div className="menu-label">
          MENU PRINCIPAL
        </div>

        <nav>
          {menu.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`nav-item ${
                activePage === item.id ? 'selected' : ''
              }`}
              onClick={() => setActivePage(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="admin">
          <div className="admin-avatar">
            {user.username.slice(0, 2).toUpperCase()}
          </div>

          <div>
            <strong>{user.username}</strong>
            <small>
              {user.role === 'admin' ? 'Administrator' : 'Security Analyst'}
            </small>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Déconnexion"
            style={{
              marginLeft: 'auto',
              background: 'transparent',
              border: 'none',
              color: '#f87171',
              cursor: 'pointer',
              fontSize: 18,
            }}
          >
            ⇥
          </button>
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <small>
              SECURITY WORKSPACE / {pageTitles[activePage]}
            </small>

            <h1>
              {pageTitles[activePage]}
            </h1>
          </div>

          <div className="status">
            <span className="status-dot" />
            Interface opérationnelle
          </div>
        </header>

        {activePage === 'dashboard' && <Dashboard />}
        {activePage === 'assets' && <Assets />}
        {activePage === 'threats' && <Threats />}
        {activePage === 'alerts' && <Alerts />}
        {activePage === 'reports' && <Reports />}

        <footer>
          © 2026 CyberSentinel · Advanced Security Monitoring Platform
        </footer>
      </main>
    </div>
  )
}

const loginPageStyle: React.CSSProperties = {
  minHeight: '100vh',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  background: '#080f1c',
  color: '#e2e8f0',
  fontFamily: 'Arial, sans-serif',
  padding: 20,
}

const loginCardStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: 420,
  boxSizing: 'border-box',
  padding: 40,
  textAlign: 'center',
  background: '#111c2e',
  border: '1px solid #26364e',
  borderRadius: 16,
  boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: 9,
  fontSize: 13,
  color: '#cbd5e1',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: 14,
  borderRadius: 8,
  border: '1px solid #334155',
  background: '#0b1423',
  color: '#ffffff',
  outline: 'none',
  fontSize: 14,
}

const loginButtonStyle: React.CSSProperties = {
  width: '100%',
  marginTop: 28,
  padding: 15,
  border: 'none',
  borderRadius: 8,
  background: '#0284c7',
  color: '#ffffff',
  fontWeight: 'bold',
  letterSpacing: 1,
}

const errorStyle: React.CSSProperties = {
  marginTop: 18,
  padding: 12,
  borderRadius: 8,
  background: '#451a1a',
  color: '#fca5a5',
  fontSize: 13,
  textAlign: 'left',
}

export default App
