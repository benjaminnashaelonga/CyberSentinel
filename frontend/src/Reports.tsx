
import { useEffect, useState } from 'react'

const API = 'http://127.0.0.1:8000'

type Period = '24h' | '7d' | '30d' | 'all'

interface ReportData {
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
    source_ip: string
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

export default function Reports() {
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState<Period>('7d')
  const [downloading, setDownloading] = useState(false)

  const generatedAt = new Date().toLocaleString('fr-FR')

  useEffect(() => {
    const loadReport = async () => {
      try {
        const response = await fetch(`${API}/dashboard/overview`)

        if (!response.ok) {
          throw new Error('Impossible de récupérer les données.')
        }

        const result: ReportData = await response.json()

        setData(result)
        setError('')
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Erreur de connexion au serveur.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadReport()
  }, [])

  const downloadPDF = async () => {
    setDownloading(true)
    setError('')

    try {
      const response = await fetch(
        `${API}/reports/pdf?period=${period}`
      )

      if (!response.ok) {
        let message = 'Erreur lors de la génération du PDF.'

        try {
          const result = await response.json()
          message = result.detail || message
        } catch {
          // Réponse non JSON
        }

        throw new Error(message)
      }

      const blob = await response.blob()

      if (blob.size === 0) {
        throw new Error('Le fichier PDF généré est vide.')
      }

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = `CyberSentinel_Report_${period}.pdf`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de télécharger le rapport.'
      )
    } finally {
      setDownloading(false)
    }
  }

  const severityLabel = (severity: string) =>
    ({
      low: 'Faible',
      medium: 'Moyenne',
      high: 'Élevée',
      critical: 'Critique',
    }[severity.toLowerCase()] || severity)

  const statusLabel = (status: string) =>
    ({
      open: 'Ouvert',
      in_progress: 'En cours',
      resolved: 'Résolu',
      unread: 'Non lue',
      read: 'Lue',
    }[status] || status)

  const formatDate = (date: string | null) =>
    date ? new Date(date).toLocaleString('fr-FR') : 'Date inconnue'

  if (loading) {
    return (
      <div className="threat-panel">
        Chargement des données de reporting...
      </div>
    )
  }

  if (!data) {
    return (
      <div className="threat-panel">
        <h2>Erreur de génération</h2>
        <p>{error || 'Aucune donnée disponible.'}</p>
        <button onClick={() => window.location.reload()}>
          Réessayer
        </button>
      </div>
    )
  }

  const stats = data.statistics
  const distribution = data.severity_distribution

  const totalSeverity = Object.values(distribution).reduce(
    (total, value) => total + value,
    0
  )

  const cards = [
    { label: 'Actifs surveillés', value: stats.total_assets },
    { label: 'Actifs opérationnels', value: stats.active_assets },
    { label: 'Événements détectés', value: stats.total_events },
    { label: 'Incidents critiques', value: stats.critical_events },
    { label: 'Total des alertes', value: stats.total_alerts },
    { label: 'Alertes non lues', value: stats.unread_alerts },
  ]

  return (
    <div className="reports-page">
      <style>{`
        .reports-page {
          display: flex;
          flex-direction: column;
          gap: 22px;
        }

        .reports-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
        }

        .reports-heading h2 {
          margin: 0 0 7px;
        }

        .reports-heading p {
          margin: 0;
          color: #94a3b8;
        }

        .report-meta {
          color: #94a3b8;
          font-size: 13px;
          margin-top: 8px;
        }

        .report-actions {
          display: flex;
          gap: 10px;
          align-items: center;
          flex-wrap: wrap;
        }

        .report-select {
          background: #111c2e;
          color: #f8fafc;
          border: 1px solid #26364d;
          border-radius: 8px;
          padding: 12px;
        }

        .report-button {
          background: #2563eb;
          color: white;
          border: 0;
          border-radius: 8px;
          padding: 12px 18px;
          cursor: pointer;
          font-weight: 600;
        }

        .report-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .report-error {
          padding: 14px;
          border-radius: 8px;
          background: #451a1a;
          color: #fecaca;
          border: 1px solid #7f1d1d;
        }

        .report-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit,minmax(160px,1fr));
          gap: 14px;
        }

        .report-card, .report-section {
          background: #111c2e;
          border: 1px solid #26364d;
          border-radius: 12px;
          padding: 20px;
        }

        .report-card span {
          display: block;
          color: #94a3b8;
          font-size: 13px;
        }

        .report-card strong {
          display: block;
          font-size: 27px;
          margin-top: 12px;
          color: #f8fafc;
        }

        .report-section h3 {
          margin: 0 0 18px;
        }

        .report-severity {
          display: grid;
          grid-template-columns: 100px 1fr 35px;
          align-items: center;
          gap: 12px;
          margin: 16px 0;
        }

        .report-track {
          height: 9px;
          background: #26364d;
          border-radius: 20px;
          overflow: hidden;
        }

        .report-fill {
          height: 100%;
          border-radius: 20px;
        }

        .report-fill.low { background: #22c55e; }
        .report-fill.medium { background: #eab308; }
        .report-fill.high { background: #f97316; }
        .report-fill.critical { background: #ef4444; }

        .report-table-wrap {
          overflow-x: auto;
        }

        .report-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 650px;
        }

        .report-table th,
        .report-table td {
          padding: 13px 10px;
          text-align: left;
          border-bottom: 1px solid #26364d;
          font-size: 13px;
        }

        .report-table th {
          color: #94a3b8;
        }

        .report-table td {
          color: #e2e8f0;
        }

        .report-badge {
          padding: 5px 9px;
          border-radius: 20px;
          background: #26364d;
          font-size: 12px;
        }

        .report-footer {
          color: #64748b;
          font-size: 12px;
          text-align: center;
          padding: 12px;
        }
      `}</style>

      <div className="reports-heading">
        <div>
          <h2>Centre de reporting SOC</h2>
          <p>Vue globale de la sécurité de votre infrastructure.</p>
          <div className="report-meta">
            Rapport généré le {generatedAt}
          </div>
        </div>

        <div className="report-actions">
          <select
            className="report-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            <option value="24h">Dernières 24 heures</option>
            <option value="7d">7 derniers jours</option>
            <option value="30d">30 derniers jours</option>
            <option value="all">Historique complet</option>
          </select>

          <button
            className="report-button"
            onClick={downloadPDF}
            disabled={downloading}
          >
            {downloading ? 'Génération en cours...' : '↓ Télécharger PDF'}
          </button>
        </div>
      </div>

      {error && (
        <div className="report-error">
          {error}
        </div>
      )}

      <section className="report-grid">
        {cards.map(card => (
          <article className="report-card" key={card.label}>
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </article>
        ))}
      </section>

      <section className="report-section">
        <h3>Répartition des menaces par gravité</h3>

        {Object.entries(distribution).map(([severity, count]) => (
          <div className="report-severity" key={severity}>
            <span>{severityLabel(severity)}</span>

            <div className="report-track">
              <div
                className={`report-fill ${severity}`}
                style={{
                  width: `${
                    totalSeverity
                      ? (count / totalSeverity) * 100
                      : 0
                  }%`,
                }}
              />
            </div>

            <strong>{count}</strong>
          </div>
        ))}

        <p className="report-meta">
          Total des événements classifiés : {totalSeverity}
        </p>
      </section>

      <section className="report-section">
        <h3>Événements de sécurité récents</h3>

        <div className="report-table-wrap">
          <table className="report-table">
            <thead>
              <tr>
                <th>Événement</th>
                <th>IP source</th>
                <th>Gravité</th>
                <th>Statut</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {data.recent_events.length === 0 ? (
                <tr>
                  <td colSpan={5}>Aucun événement enregistré.</td>
                </tr>
              ) : (
                data.recent_events.map(event => (
                  <tr key={event.id}>
                    <td>{event.title}</td>
                    <td>{event.source_ip || 'Inconnue'}</td>
                    <td>
                      <span className="report-badge">
                        {severityLabel(event.severity)}
                      </span>
                    </td>
                    <td>{statusLabel(event.status)}</td>
                    <td>{formatDate(event.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="report-section">
        <h3>Alertes récentes</h3>

        <div className="report-table-wrap">
          <table className="report-table">
            <thead>
              <tr>
                <th>Alerte</th>
                <th>Gravité</th>
                <th>Statut</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {data.recent_alerts.length === 0 ? (
                <tr>
                  <td colSpan={4}>Aucune alerte enregistrée.</td>
                </tr>
              ) : (
                data.recent_alerts.map(alert => (
                  <tr key={alert.id}>
                    <td>{alert.title}</td>
                    <td>
                      <span className="report-badge">
                        {severityLabel(alert.severity)}
                      </span>
                    </td>
                    <td>{statusLabel(alert.status)}</td>
                    <td>{formatDate(alert.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="report-footer">
        CyberSentinel · Rapport de sécurité généré à partir des données du serveur
      </div>
    </div>
  )
}
