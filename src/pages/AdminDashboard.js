import React, { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import {
  BarChart2,
  AlertTriangle,
  CheckCircle,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

/* ---------- CONFIG API ---------- */
const BACKEND = "http://localhost:5000";
const ADMIN_HEADERS = { "X-API-KEY": "ma_clef_admin_super_secrete" };
const jsonHeaders = {
  ...ADMIN_HEADERS,
  "Content-Type": "application/json",
};

/* =================================================================== */
/*                         DASHBOARD ADMIN                             */
/* =================================================================== */
export default function AdminDashboard({ onLogout }) {
  const [stats, setStats] = useState(null);

  const [signalements, setSignalements] = useState([]);
  const [statutFiltre, setStatutFiltre] = useState("");
  const [loadingTable, setLoadingTable] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [savingId, setSavingId] = useState(null);

  // Modal
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [modalStatut, setModalStatut] = useState("en attente");
  const [modalComment, setModalComment] = useState("");

  const withHost = (u) => (u?.startsWith("http") ? u : u ? `${BACKEND}${u}` : null);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchSignalements();
    const onEsc = (e) => e.key === "Escape" && setIsOpen(false);
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statutFiltre]);

  /* ---------------- Stats ---------------- */
  const fetchStats = async () => {
    try {
      const res = await fetch(`${BACKEND}/api/statistiques`, {
        headers: ADMIN_HEADERS,
      });
      const data = await res.json();
      setStats({
        total: data.signalementsTotal ?? 0,
        critiques: data.critiques ?? 0,
        resolus: data.resolus ?? 0,
      });
    } catch (e) {
      console.error(e);
      setStats({ total: 0, critiques: 0, resolus: 0 });
    }
  };

  /* ---------------- Liste ---------------- */
  const fetchSignalements = async () => {
    setLoadingTable(true);
    try {
      const url = statutFiltre
        ? `${BACKEND}/api/admin/signalements?statut=${encodeURIComponent(
            statutFiltre
          )}`
        : `${BACKEND}/api/admin/signalements`;

      const res = await fetch(url, { headers: ADMIN_HEADERS });
      const data = await res.json();

      setSignalements(
        (Array.isArray(data) ? data : []).map((s) => ({
          ...s,
          localStatut: s.statut,
          localCommentaire: s.commentaire || "",
        }))
      );
    } catch (e) {
      console.error(e);
      setSignalements([]);
    } finally {
      setLoadingTable(false);
    }
  };

  /* ------------- Update ONE -------------- */
  const updateSignalement = async (id, statut, commentaire) => {
    // Optimiste: mémoriser l’ancienne ligne pour rollback si échec
    const old = signalements.find((x) => x.id === id);
    setSavingId(id);
    // Optimistic UI
    setSignalements((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, statut, localStatut: statut, commentaire, localCommentaire: commentaire } : it
      )
    );

    try {
      const res = await fetch(`${BACKEND}/api/admin/signalements/${id}`, {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({ statut, commentaire }),
      });

      // Lire la réponse pour obtenir le message d'erreur si besoin
      let payload = {};
      try {
        payload = await res.json();
      } catch {
        /* no-op */
      }

      if (!res.ok) {
        // rollback si ça passe pas
        setSignalements((prev) =>
          prev.map((it) => (it.id === id ? { ...it, ...old } : it))
        );
        const msg = payload?.message || "Erreur lors de la mise à jour";
        alert(`❌ ${msg}`);
        return;
      }

      // Refetch pour être sûr d’être aligné avec le backend
      await Promise.all([fetchSignalements(), fetchStats()]);
    } catch (e) {
      console.error(e);
      // rollback si réseau HS
      setSignalements((prev) =>
        prev.map((it) => (it.id === id ? { ...it, ...old } : it))
      );
      alert("❌ Erreur réseau lors de la mise à jour");
    } finally {
      setSavingId(null);
    }
  };

  /* ---------------- Delete ALL ---------------- */
  const handleClearAll = async () => {
    const ok = window.confirm("Supprimer TOUT l’historique ? Action irréversible.");
    if (!ok) return;

    try {
      setClearing(true);
      const res = await fetch(`${BACKEND}/api/admin/signalements`, {
        method: "DELETE",
        headers: ADMIN_HEADERS,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Erreur serveur");
      alert(data.message || "Historique supprimé.");
      await Promise.all([fetchSignalements(), fetchStats()]);
    } catch (e) {
      console.error(e);
      alert("❌ Erreur lors de la suppression");
    } finally {
      setClearing(false);
    }
  };

  /* ---------------- Modal helpers ---------------- */
  const openModal = (index) => {
    setCurrentIndex(index);
    const s = signalements[index];
    setModalStatut(s.localStatut || s.statut || "en attente");
    setModalComment(s.localCommentaire || s.commentaire || "");
    setIsOpen(true);
  };

  const closeModal = () => setIsOpen(false);

  const goPrev = () => {
    if (!signalements.length) return;
    const i = (currentIndex - 1 + signalements.length) % signalements.length;
    openModal(i);
  };

  const goNext = () => {
    if (!signalements.length) return;
    const i = (currentIndex + 1) % signalements.length;
    openModal(i);
  };

  const saveFromModal = async () => {
    const s = signalements[currentIndex];
    await updateSignalement(s.id, modalStatut, modalComment);
    closeModal();
  };

  if (!stats) return <p className="p-4">Chargement…</p>;

  return (
    <div className="flex min-h-screen bg-orange-50">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 p-6">
        <h1 className="text-3xl font-bold text-orange-600 mb-8">
          Bienvenue administrateur
        </h1>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <StatCard
            label="Signalements totaux"
            value={stats.total}
            tone="orange"
            icon={<BarChart2 size={28} />}
          />
          <StatCard
            label="Critiques"
            value={stats.critiques}
            tone="red"
            icon={<AlertTriangle size={28} />}
          />
          <StatCard
            label="Résolus"
            value={stats.resolus}
            tone="green"
            icon={<CheckCircle size={28} />}
          />
        </div>

        {/* Filtre + Vider */}
        <div className="mb-4 flex items-center gap-3 justify-between flex-wrap">
          <select
            value={statutFiltre}
            onChange={(e) => setStatutFiltre(e.target.value)}
            className="p-2 border border-orange-300 rounded bg-white"
          >
            <option value="">Tous les statuts</option>
            <option value="en attente">En attente</option>
            <option value="en cours">En cours</option>
            <option value="traité">Traité</option>
          </select>

          <button
            onClick={handleClearAll}
            disabled={clearing}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold shadow-md transition-all text-white
              ${
                clearing
                  ? "bg-red-300 cursor-not-allowed"
                  : "bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800 active:scale-95"
              }`}
          >
            🗑 {clearing ? "Suppression…" : "Vider l’historique"}
          </button>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-xl">
          <div className="px-6 pt-6 pb-4 border-b">
            <h2 className="text-lg font-semibold text-orange-600">
              Signalements récents
            </h2>
            <p className="text-sm text-gray-500">
              Liste des derniers signalements enregistrés
            </p>
          </div>

          {loadingTable ? (
            <div className="p-6 text-gray-500">Chargement…</div>
          ) : signalements.length === 0 ? (
            <div className="p-6 text-gray-500">Aucun signalement trouvé.</div>
          ) : (
            <div className="p-6 overflow-auto max-h-[70vh]">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white/95 backdrop-blur border-b">
                  <tr className="text-gray-700">
                    <th className="py-3 px-4 text-left">Catégorie</th>
                    <th className="px-4 text-left">Photo</th>
                    <th className="px-4 text-left min-w-[16rem]">Description</th>
                    <th className="px-4 text-left">Statut</th>
                    <th className="px-4 text-left min-w-[18rem]">Commentaire</th>
                    <th className="px-4 text-left whitespace-nowrap">Date</th>
                    <th className="px-4 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {signalements.map((s, idx) => {
                    const imgSrc = withHost(s.photo_url);
                    const isSaving = savingId === s.id;

                    return (
                      <tr key={s.id} className="border-b hover:bg-gray-50 align-top">
                        <td className="py-3 px-4 font-medium">{s.categorie}</td>

                        <td className="py-3 px-4">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt=""
                              className="h-16 w-16 object-cover rounded cursor-zoom-in"
                              onClick={() => openModal(idx)}
                              title="Cliquer pour agrandir et éditer"
                            />
                          ) : (
                            "—"
                          )}
                        </td>

                        <td className="px-4">{s.description}</td>

                        <td className="px-4">
                          <select
                            value={s.localStatut}
                            onChange={(e) =>
                              setSignalements((prev) =>
                                prev.map((it) =>
                                  it.id === s.id
                                    ? { ...it, localStatut: e.target.value }
                                    : it
                                )
                              )
                            }
                            className="text-sm border rounded p-1 bg-white"
                            disabled={isSaving}
                          >
                            <option value="en attente">En attente</option>
                            <option value="en cours">En cours</option>
                            <option value="traité">Traité</option>
                          </select>
                        </td>

                        <td className="px-4">
                          <textarea
                            value={s.localCommentaire}
                            onChange={(e) =>
                              setSignalements((prev) =>
                                prev.map((it) =>
                                  it.id === s.id
                                    ? { ...it, localCommentaire: e.target.value }
                                    : it
                                )
                              )
                            }
                            className="border rounded p-1 text-sm w-full resize-none"
                            rows={2}
                            placeholder="Ajouter un commentaire…"
                            disabled={isSaving}
                          />
                        </td>

                        <td className="px-4 whitespace-nowrap">{new Date((s.date_creation || '').replace(' ', 'T') + 'Z').toLocaleString(undefined, { timeZone: 'UTC' })}</td>

                        <td className="px-4">
                          <button
                            onClick={() =>
                              updateSignalement(
                                s.id,
                                s.localStatut,
                                s.localCommentaire
                              )
                            }
                            disabled={isSaving}
                            className={`text-white px-2 py-1 rounded text-xs ${
                              isSaving
                                ? "bg-orange-300 cursor-not-allowed"
                                : "bg-orange-600 hover:bg-orange-700"
                            }`}
                          >
                            {isSaving ? "Enregistrement…" : "Enregistrer"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* -------- Modal image + édition -------- */}
      {isOpen && currentIndex >= 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-white w-[95vw] max-w-5xl rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex">
              {/* Image */}
              <div className="w-full md:w-1/2 bg-black flex items-center justify-center">
                {withHost(signalements[currentIndex]?.photo_url) ? (
                  <img
                    src={withHost(signalements[currentIndex]?.photo_url)}
                    alt=""
                    className="max-h-[80vh] object-contain"
                  />
                ) : (
                  <div className="text-white/80 p-6">Aucune photo</div>
                )}
              </div>

              {/* Panneau détails/édition */}
              <div className="w-full md:w-1/2 p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">
                      {signalements[currentIndex]?.categorie}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {new Date(((signalements[currentIndex]?.date_creation) || '').replace(' ', 'T') + 'Z').toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={closeModal}
                    className="p-2 rounded hover:bg-gray-100"
                    aria-label="Fermer"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="text-sm bg-gray-50 border rounded p-3 max-h-32 overflow-auto">
                  {signalements[currentIndex]?.description}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Statut</label>
                  <select
                    className="w-full border rounded p-2 bg-white"
                    value={modalStatut}
                    onChange={(e) => setModalStatut(e.target.value)}
                  >
                    <option value="en attente">En attente</option>
                    <option value="en cours">En cours</option>
                    <option value="traité">Traité</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Commentaire
                  </label>
                  <textarea
                    rows={4}
                    className="w-full border rounded p-2"
                    placeholder="Ajouter un commentaire…"
                    value={modalComment}
                    onChange={(e) => setModalComment(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex gap-2">
                    <button
                      onClick={goPrev}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded border hover:bg-gray-50"
                    >
                      <ChevronLeft size={16} /> Précédent
                    </button>
                    <button
                      onClick={goNext}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded border hover:bg-gray-50"
                    >
                      Suivant <ChevronRight size={16} />
                    </button>
                  </div>

                  <button
                    onClick={saveFromModal}
                    className="bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700"
                  >
                    Enregistrer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------- UI : StatCard -------------------- */
function StatCard({ label, value, tone = "slate", icon }) {
  const tones = {
    slate: "bg-white",
    red: "bg-red-50 ring-1 ring-red-100",
    green: "bg-green-50 ring-1 ring-green-100",
    orange: "bg-orange-50 ring-1 ring-orange-100",
  };
  const textColors = {
    slate: "text-slate-800",
    red: "text-red-700",
    green: "text-green-700",
    orange: "text-orange-700",
  };

  return (
    <div
      className={`${tones[tone]} rounded-2xl shadow p-5 flex flex-col items-center justify-center`}
    >
      <div className="mb-2">{icon}</div>
      <div className="text-sm text-slate-500">{label}</div>
      <div className={`text-4xl font-extrabold mt-1 ${textColors[tone]}`}>
        {value}
      </div>
    </div>
  );
}
