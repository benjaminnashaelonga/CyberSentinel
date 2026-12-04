
import { useEffect, useState } from "react";

const API_URL = "http://127.0.0.1:8000";

interface Threat {
  id: number;
  title: string;
  description: string | null;
  severity: string;
  source_ip: string | null;
  status: string;
  created_at: string | null;
}

const emptyForm = {
  title: "",
  description: "",
  severity: "medium",
  source_ip: "",
  status: "open",
};

function Threats() {
  const [threats, setThreats] = useState<Threat[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadThreats = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("cybersentinel_token");

      if (!token) {
        throw new Error("Session expirée. Veuillez vous reconnecter.");
      }

      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (severityFilter) params.set("severity", severityFilter);
      if (statusFilter) params.set("status", statusFilter);

      const response = await fetch(
        `${API_URL}/threats/?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        localStorage.removeItem("cybersentinel_token");
        throw new Error("Authentification expirée. Veuillez vous reconnecter.");
      }

      if (!response.ok) {
        throw new Error(`Erreur HTTP ${response.status} : impossible de charger les menaces.`);
      }

      const data = await response.json();
      setThreats(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur de connexion."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadThreats();
  }, [search, severityFilter, statusFilter]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setError("");

      const token = localStorage.getItem("cybersentinel_token");

      if (!token) {
        throw new Error("Session expirée. Veuillez vous reconnecter.");
      }

      const payload = {
        ...form,
        source_ip: form.source_ip || null,
        description: form.description || null,
      };

      const response = await fetch(
        editingId
          ? `${API_URL}/threats/${editingId}`
          : `${API_URL}/threats/`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (response.status === 401) {
        localStorage.removeItem("cybersentinel_token");
        throw new Error("Authentification expirée. Veuillez vous reconnecter.");
      }

      if (!response.ok) {
        throw new Error("Échec de l'enregistrement.");
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadThreats();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur d'enregistrement."
      );
    }
  };

  const editThreat = (threat: Threat) => {
    setEditingId(threat.id);
    setForm({
      title: threat.title,
      description: threat.description || "",
      severity: threat.severity,
      source_ip: threat.source_ip || "",
      status: threat.status,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteThreat = async (id: number) => {
    if (!window.confirm("Supprimer définitivement cette menace ?")) return;

    try {
      setError("");

      const token = localStorage.getItem("cybersentinel_token");

      if (!token) {
        throw new Error("Session expirée. Veuillez vous reconnecter.");
      }

      const response = await fetch(`${API_URL}/threats/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        localStorage.removeItem("cybersentinel_token");
        throw new Error("Authentification expirée. Veuillez vous reconnecter.");
      }

      if (!response.ok) {
        throw new Error("Impossible de supprimer cette menace.");
      }

      await loadThreats();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur de suppression."
      );
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const severityLabel = (value: string) => ({
    low: "Faible",
    medium: "Moyenne",
    high: "Élevée",
    critical: "Critique",
  }[value] || value);

  const statusLabel = (value: string) => ({
    open: "Ouverte",
    in_progress: "En cours",
    resolved: "Résolue",
  }[value] || value);

  return (
    <div className="threats-page">
      <div className="threats-header">
        <div>
          <h1>Gestion des menaces</h1>
          <p>Surveillance et gestion des événements de sécurité.</p>
        </div>
        <div className="threats-total">{threats.length} menace(s)</div>
      </div>

      {error && <div className="threat-error">{error}</div>}

      <section className="threat-panel">
        <h2>{editingId ? "Modifier la menace" : "Nouvelle menace"}</h2>

        <form onSubmit={handleSubmit} className="threat-form">
          <div className="threat-form-grid">
            <label>
              Titre
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex : Tentative d'intrusion"
              />
            </label>

            <label>
              Adresse IP source
              <input
                value={form.source_ip}
                onChange={(e) => setForm({ ...form, source_ip: e.target.value })}
                placeholder="Ex : 192.168.1.10"
              />
            </label>

            <label>
              Gravité
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
              >
                <option value="low">Faible</option>
                <option value="medium">Moyenne</option>
                <option value="high">Élevée</option>
                <option value="critical">Critique</option>
              </select>
            </label>

            <label>
              Statut
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="open">Ouverte</option>
                <option value="in_progress">En cours</option>
                <option value="resolved">Résolue</option>
              </select>
            </label>

            <label className="threat-description">
              Description
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Décris l'événement de sécurité..."
              />
            </label>
          </div>

          <div className="threat-actions">
            <button type="submit" className="threat-primary">
              {editingId ? "Enregistrer les modifications" : "Ajouter la menace"}
            </button>

            {editingId && (
              <button type="button" className="threat-secondary" onClick={cancelEdit}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="threat-panel">
        <div className="threat-toolbar">
          <h2>Menaces détectées</h2>

          <div className="threat-filters">
            <input
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="">Toutes les gravités</option>
              <option value="low">Faible</option>
              <option value="medium">Moyenne</option>
              <option value="high">Élevée</option>
              <option value="critical">Critique</option>
            </select>

            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Tous les statuts</option>
              <option value="open">Ouverte</option>
              <option value="in_progress">En cours</option>
              <option value="resolved">Résolue</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p>Chargement des menaces...</p>
        ) : (
          <div className="threat-table-wrapper">
            <table className="threat-table">
              <thead>
                <tr>
                  <th>Menace</th>
                  <th>IP source</th>
                  <th>Gravité</th>
                  <th>Statut</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {threats.length === 0 ? (
                  <tr>
                    <td colSpan={6}>Aucune menace trouvée.</td>
                  </tr>
                ) : (
                  threats.map((threat) => (
                    <tr key={threat.id}>
                      <td>
                        <strong>{threat.title}</strong>
                        <small>{threat.description}</small>
                      </td>
                      <td>{threat.source_ip || "Non renseignée"}</td>
                      <td>
                        <span className={`threat-badge ${threat.severity}`}>
                          {severityLabel(threat.severity)}
                        </span>
                      </td>
                      <td>{statusLabel(threat.status)}</td>
                      <td>
                        {threat.created_at
                          ? new Date(threat.created_at).toLocaleString("fr-FR")
                          : "—"}
                      </td>
                      <td>
                        <button className="threat-edit" onClick={() => editThreat(threat)}>
                          Modifier
                        </button>
                        <button className="threat-delete" onClick={() => deleteThreat(threat.id)}>
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Threats;
