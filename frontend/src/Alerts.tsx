
import { useEffect, useState } from 'react'

const API = 'http://127.0.0.1:8000'

interface Alert {
  id: number
  title: string
  message: string | null
  severity: string
  status: string
  event_id: number | null
  created_at: string
}

export default function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState('')
  const [status, setStatus] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)

  const [form, setForm] = useState({
    title: '',
    message: '',
    severity: 'medium',
    status: 'unread'
  })

  const loadAlerts = async () => {
    try {
      const params = new URLSearchParams()

      if (search) params.append('search', search)
      if (severity) params.append('severity', severity)
      if (status) params.append('status', status)

      const response = await fetch(`${API}/alerts/?${params}`)

      if (!response.ok) throw new Error('Erreur de chargement')

      const result: Alert[] = await response.json()

      setAlerts(result)
      setError('')
    } catch (err) {
      console.error('Erreur API:', err)
      setError('Impossible de communiquer avec le serveur.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    loadAlerts()

    const interval = setInterval(loadAlerts, 2000)

    return () => clearInterval(interval)
  }, [search, severity, status])

  const resetForm = () => {
    setForm({
      title: '',
      message: '',
      severity: 'medium',
      status: 'unread'
    })
    setEditingId(null)
  }

  const saveAlert = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const url = editingId
        ? `${API}/alerts/${editingId}`
        : `${API}/alerts/`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })

      if (!response.ok) throw new Error('Erreur enregistrement')

      resetForm()
      await loadAlerts()
    } catch (err) {
      console.error(err)
      alert('Impossible d’enregistrer cette alerte.')
    }
  }

  const editAlert = (item: Alert) => {
    setEditingId(item.id)

    setForm({
      title: item.title,
      message: item.message || '',
      severity: item.severity,
      status: item.status
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const deleteAlert = async (id: number) => {
    if (!window.confirm('Supprimer cette alerte ?')) return

    try {
      const response = await fetch(`${API}/alerts/${id}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Erreur suppression')

      await loadAlerts()
    } catch (err) {
      console.error(err)
      alert('Impossible de supprimer cette alerte.')
    }
  }

  const markAsRead = async (item: Alert) => {
    if (item.status === 'read') return

    try {
      const response = await fetch(`${API}/alerts/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: item.title,
          message: item.message || '',
          severity: item.severity,
          status: 'read'
        })
      })

      if (!response.ok) throw new Error('Erreur de mise à jour')

      await loadAlerts()
    } catch (err) {
      console.error(err)
      alert('Impossible de marquer cette alerte comme lue.')
    }
  }

  const severityLabel = (value: string) => ({
    low: 'Faible',
    medium: 'Moyenne',
    high: 'Élevée',
    critical: 'Critique'
  }[value] || value)

  const unreadCount = alerts.filter(item => item.status === 'unread').length
  const criticalCount = alerts.filter(item => item.severity === 'critical').length

  return (
    <div className="threats-page">

      <div className="threats-header">
        <div>
          <h1>Centre des alertes</h1>
          <p>Surveillance et gestion des alertes de sécurité</p>
        </div>

        <span className="threat-count">
          {alerts.length} alertes
        </span>
      </div>

      <section className="stats">
        <article className="stat-card">
          <span>Total des alertes</span>
          <strong>{alerts.length}</strong>
          <small>Alertes enregistrées</small>
        </article>

        <article className="stat-card">
          <span>Alertes non lues</span>
          <strong>{unreadCount}</strong>
          <small>En attente de traitement</small>
        </article>

        <article className="stat-card">
          <span>Alertes critiques</span>
          <strong>{criticalCount}</strong>
          <small>Nécessitent une attention</small>
        </article>

        <article className="stat-card">
          <span>Surveillance</span>
          <strong>LIVE</strong>
          <small>Actualisation toutes les 2 secondes</small>
        </article>
      </section>

      <div className="threat-panel">
        <h2>{editingId ? 'Modifier une alerte' : 'Nouvelle alerte'}</h2>

        <form className="threat-form" onSubmit={saveAlert}>
          <div className="threat-form-grid">
            <input
              placeholder="Titre de l'alerte"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              required
            />

            <select
              value={form.severity}
              onChange={e => setForm({ ...form, severity: e.target.value })}
            >
              <option value="low">Faible</option>
              <option value="medium">Moyenne</option>
              <option value="high">Élevée</option>
              <option value="critical">Critique</option>
            </select>

            <select
              value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}
            >
              <option value="unread">Non lue</option>
              <option value="read">Lue</option>
            </select>
          </div>

          <textarea
            placeholder="Description de l'alerte..."
            value={form.message}
            onChange={e => setForm({ ...form, message: e.target.value })}
            rows={3}
          />

          <div className="threat-actions">
            <button type="submit" className="threat-primary-btn">
              {editingId ? 'Enregistrer les modifications' : 'Créer l’alerte'}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="threat-panel">
        <h2>Liste des alertes</h2>

        <div className="threat-filters">
          <input
            placeholder="Rechercher une alerte..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            value={severity}
            onChange={e => setSeverity(e.target.value)}
          >
            <option value="">Toutes les gravités</option>
            <option value="low">Faible</option>
            <option value="medium">Moyenne</option>
            <option value="high">Élevée</option>
            <option value="critical">Critique</option>
          </select>

          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
          >
            <option value="">Tous les statuts</option>
            <option value="unread">Non lues</option>
            <option value="read">Lues</option>
          </select>
        </div>

        {error && (
          <p className="error-message">{error}</p>
        )}

        {loading ? (
          <p>Chargement des alertes...</p>
        ) : alerts.length === 0 ? (
          <p>Aucune alerte trouvée.</p>
        ) : (
          <div className="threat-table-wrapper">
            <table className="threat-table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th>Gravité</th>
                  <th>Statut</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {alerts.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                      <br />
                      <small>{item.message}</small>
                    </td>

                    <td>
                      <span className={`threat-badge ${item.severity}`}>
                        {severityLabel(item.severity)}
                      </span>
                    </td>

                    <td>
                      {item.status === 'read' ? 'Lue' : 'Non lue'}
                    </td>

                    <td>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString('fr-FR')
                        : '—'}
                    </td>

                    <td>
                      {item.status !== 'read' && (
                        <button onClick={() => markAsRead(item)}>
                          Marquer comme lue
                        </button>
                      )}

                      <button onClick={() => editAlert(item)}>
                        Modifier
                      </button>

                      <button onClick={() => deleteAlert(item.id)}>
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
