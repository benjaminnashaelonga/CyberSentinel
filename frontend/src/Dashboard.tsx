
import { useEffect, useState } from 'react'

const API = 'http://127.0.0.1:8000'

interface DashboardData {
  statistics: {
    total_assets: number
    active_assets: number
    total_events: number
    critical_events: number
    total_alerts: number
    unread_alerts: number
  }
  severity_distribution: {
    low: number
    medium: number
    high: number
    critical: number
  }
  recent_events: {
    id: number
    title: string
    severity: string
    source_ip: string | null
    status: string
    created_at: string | null
  }[]
  recent_alerts: {
    id: number
    title: string
    severity: string
    status: string
    created_at: string | null
  }[]
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const loadDashboard = async () => {
      try {
        const token = localStorage.getItem('cybersentinel_token')

        if (!token) {
          throw new Error('Session expirée. Veuillez vous reconnecter.')
        }

        const response = await fetch(`${API}/dashboard/overview`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.status === 401) {
          localStorage.removeItem('cybersentinel_token')
          throw new Error('Authentification expirée. Veuillez vous reconnecter.')
        }

        if (!response.ok) {
          throw new Error(`Erreur HTTP ${response.status}`)
        }

        const result: DashboardData = await response.json()

        if (mounted) {
          setData(result)
          setError('')
          setLoading(false)
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Impossible de contacter le serveur.'
          )
          setLoading(false)
        }
      }
    }

    loadDashboard()

    const interval = window.setInterval(loadDashboard, 10000)

    return () => {
      mounted = false
      window.clearInterval(interval)
    }
  }, [])

  if (loading && !data) {
    return <p>Chargement du centre de sécurité...</p>
  }

  if (error && !data) {
    return (
      <section className="page-panel">
        <h2>Accès au centre de sécurité impossible</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Réessayer
        </button>
      </section>
    )
  }

  if (!data) return null

  const stats = data.statistics
  const distribution = data.severity_distribution
  const maxSeverity = Math.max(1, ...Object.values(distribution))

  const cards = [
    {
      label: 'Actifs surveillés',
      value: stats.total_assets,
      detail: `${stats.active_assets} actifs opérationnels`,
    },
    {
      label: 'Événements détectés',
      value: stats.total_events,
      detail: 'Événements enregistrés',
    },
    {
      label: 'Incidents critiques',
      value: stats.critical_events,
      detail: 'Gravité élevée et critique',
    },
    {
      label: 'Alertes non lues',
      value: stats.unread_alerts,
      detail: `${stats.total_alerts} alertes au total`,
    },
  ]

  return (
    <div className="soc-dashboard">
      <section className="welcome">
        <span className="eyebrow">SECURITY OVERVIEW</span>
        <h2>Bienvenue sur CyberSentinel</h2>
        <p>Surveillez votre infrastructure et protégez vos systèmes.</p>
      </section>

      {error && (
        <p className="error-message">
          Actualisation impossible : {error}. Les dernières données restent affichées.
        </p>
      )}

      <section className="stats">
        {cards.map(card => (
          <article className="stat-card" key={card.label}>
            <span>{card.label}</span>
            <strong>{card.value.toString().padStart(2, '0')}</strong>
            <small>{card.detail}</small>
          </article>
        ))}
      </section>

      <section className="content">
        <article>
          <h3>Répartition des menaces</h3>
          {Object.entries(distribution).map(([severity, count]) => (
            <div className="severity-row" key={severity}>
              <div className="severity-info">
                <span>{severity.toUpperCase()}</span>
                <strong>{count}</strong>
              </div>
              <div className="severity-track">
                <div
                  className={`severity-fill ${severity}`}
                  style={{ width: `${(count / maxSeverity) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </article>

        <article>
          <h3>État de surveillance</h3>
          <div className="monitor">
            <div className="monitor-circle">SOC</div>
            <strong>Système connecté</strong>
            <p>Données reçues depuis le serveur.</p>
            <small>{stats.active_assets} actifs opérationnels</small>
          </div>
        </article>
      </section>

      <section className="content">
        <article>
          <h3>Activité de sécurité récente</h3>
          {data.recent_events.length === 0 ? (
            <p>Aucun événement enregistré.</p>
          ) : (
            data.recent_events.map(event => (
              <div className="activity-item" key={event.id}>
                <strong>{event.title}</strong>
                <span>
                  {event.severity} · {event.source_ip || 'IP inconnue'}
                </span>
                <small>
                  {event.created_at
                    ? new Date(event.created_at).toLocaleString('fr-FR')
                    : 'Date inconnue'}
                </small>
              </div>
            ))
          )}
        </article>

        <article>
          <h3>Alertes récentes</h3>
          {data.recent_alerts.length === 0 ? (
            <p>Aucune alerte enregistrée.</p>
          ) : (
            data.recent_alerts.map(alert => (
              <div className="activity-item" key={alert.id}>
                <strong>{alert.title}</strong>
                <span>{alert.severity} · {alert.status}</span>
                <small>
                  {alert.created_at
                    ? new Date(alert.created_at).toLocaleString('fr-FR')
                    : 'Date inconnue'}
                </small>
              </div>
            ))
          )}
        </article>
      </section>
    </div>
  )
}
