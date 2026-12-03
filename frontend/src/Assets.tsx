
import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://127.0.0.1:8000'

interface Asset {
  id: number
  name: string
  ip_address: string
  asset_type: string | null
  status: string
}

const emptyForm = {
  name: '',
  ip_address: '',
  asset_type: 'Server',
  status: 'active',
}

export default function Assets() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  async function loadAssets() {
    try {
      setError('')
      const response = await fetch(`${API_URL}/assets/`)
      if (!response.ok) throw new Error('Impossible de charger les actifs.')
      setAssets(await response.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAssets()
  }, [])

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function openEdit(asset: Asset) {
    setEditingId(asset.id)
    setForm({
      name: asset.name,
      ip_address: asset.ip_address,
      asset_type: asset.asset_type || '',
      status: asset.status,
    })
    setShowForm(true)
  }

  async function saveAsset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      const url = editingId
        ? `${API_URL}/assets/${editingId}`
        : `${API_URL}/assets/`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      if (!response.ok) {
        throw new Error('Échec de l’enregistrement de cet actif.')
      }

      setShowForm(false)
      setForm(emptyForm)
      setEditingId(null)
      await loadAssets()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteAsset(asset: Asset) {
    if (!window.confirm(`Supprimer ${asset.name} ?`)) return

    try {
      const response = await fetch(`${API_URL}/assets/${asset.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Suppression impossible.')
      await loadAssets()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur.')
    }
  }

  const activeCount = assets.filter(a => a.status === 'active').length
  const inactiveCount = assets.length - activeCount

  return (
    <section className="assets-page">
      <div className="welcome">
        <div>
          <span className="eyebrow">INFRASTRUCTURE SECURITY</span>
          <h2>Gestion des actifs</h2>
          <p>Inventoriez et surveillez vos équipements informatiques.</p>
        </div>
        <button className="asset-primary-btn" onClick={openCreate}>
          + Ajouter un actif
        </button>
      </div>

      <div className="stats-grid">
        <article className="stat-card">
          <div className="stat-top">Total des actifs</div>
          <div className="stat-value">{assets.length}</div>
          <div className="stat-change blue">Équipements enregistrés</div>
        </article>

        <article className="stat-card">
          <div className="stat-top">Actifs opérationnels</div>
          <div className="stat-value">{activeCount}</div>
          <div className="stat-change green">En fonctionnement</div>
        </article>

        <article className="stat-card">
          <div className="stat-top">Actifs inactifs</div>
          <div className="stat-value">{inactiveCount}</div>
          <div className="stat-change orange">À vérifier</div>
        </article>

        <article className="stat-card">
          <div className="stat-top">Synchronisation</div>
          <div className="stat-value">API</div>
          <div className="stat-change green">FastAPI / MySQL</div>
        </article>
      </div>

      {error && <div className="asset-error">{error}</div>}

      {showForm && (
        <form className="panel asset-form" onSubmit={saveAsset}>
          <h3>{editingId ? 'Modifier un actif' : 'Nouvel actif'}</h3>

          <label>
            Nom de l'équipement
            <input
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="Ex : Serveur principal"
            />
          </label>

          <label>
            Adresse IP
            <input
              required
              value={form.ip_address}
              onChange={e => setForm({ ...form, ip_address: e.target.value })}
              placeholder="192.168.1.10"
            />
          </label>

          <label>
            Type d'équipement
            <select
              value={form.asset_type}
              onChange={e => setForm({ ...form, asset_type: e.target.value })}
            >
              <option value="Server">Serveur</option>
              <option value="Workstation">Poste de travail</option>
              <option value="Router">Routeur</option>
              <option value="Firewall">Pare-feu</option>
              <option value="Database">Base de données</option>
              <option value="Other">Autre</option>
            </select>
          </label>

          <label>
            Statut
            <select
              value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}
            >
              <option value="active">Actif</option>
              <option value="inactive">Inactif</option>
            </select>
          </label>

          <div className="asset-form-actions">
            <button type="button" className="asset-secondary-btn"
              onClick={() => setShowForm(false)}>
              Annuler
            </button>
            <button type="submit" className="asset-primary-btn" disabled={saving}>
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      )}

      <article className="panel alerts-panel">
        <div className="panel-heading">
          <div>
            <h3>Inventaire des équipements</h3>
            <p>Liste des actifs enregistrés dans MySQL</p>
          </div>
          <button className="asset-secondary-btn" onClick={loadAssets}>
            Actualiser ↻
          </button>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>NOM</th>
                <th>ADRESSE IP</th>
                <th>TYPE</th>
                <th>STATUT</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5}>Chargement des actifs...</td></tr>
              ) : assets.length === 0 ? (
                <tr><td colSpan={5}>Aucun actif enregistré.</td></tr>
              ) : assets.map(asset => (
                <tr key={asset.id}>
                  <td className="event-name">{asset.name}</td>
                  <td>{asset.ip_address}</td>
                  <td>{asset.asset_type || 'Non défini'}</td>
                  <td>
                    <span className={`severity ${asset.status === 'active' ? 'faible' : 'critique'}`}>
                      {asset.status === 'active' ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td>
                    <button className="asset-action" onClick={() => openEdit(asset)}>
                      Modifier
                    </button>
                    <button className="asset-action danger"
                      onClick={() => deleteAsset(asset)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  )
}
