import React, { useEffect, useState } from "react";
import { listMySignalements, formatGmtPlus1 } from "../services/api";
import { useNavigate } from "react-router-dom";

function getStatusStyle(statut) {
  switch (statut) {
    case "en attente": return "bg-yellow-100 text-yellow-700";
    case "en cours":   return "bg-blue-100 text-blue-700";
    case "traité":     return "bg-green-100 text-green-700";
    default:            return "bg-gray-100 text-gray-600";
  }
}

export default function HistoriquePage() {
  const [signalements, setSignalements] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const items = await listMySignalements();
        setSignalements(items);
      } catch (e) {
        setError(e.message || "Erreur de chargement");
      }
    })();
  }, []);

  return (
    <div
      className="min-h-screen bg-cover bg-center relative"
      style={{ backgroundImage: `url('/background.png')` }}
    >
      <div className="absolute inset-0 backdrop-blur-[3px] bg-white/20" />
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl md:text-3xl font-extrabold text-orange-600 tracking-tight">
            Historique de mes signalements
          </h1>
          <button
            onClick={() => navigate("/dashboard-user")}
            className="bg-white text-orange-700 border border-orange-400 px-4 py-2.5 rounded-xl shadow hover:bg-orange-50"
          >
            ← Retour
          </button>
        </div>

        <div className="bg-white/85 backdrop-blur rounded-2xl shadow-xl p-6">
          {error && <p className="text-red-600 mb-3">❌ {error}</p>}

          {signalements.length === 0 ? (
            <p className="text-gray-600">Aucun signalement trouvé.</p>
          ) : (
            <div className="max-h-[70vh] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-gray-700 border-b sticky top-0 bg-white">
                  <tr>
                    <th className="py-2">Catégorie</th>
                    <th>Description</th>
                    <th>Statut</th>
                    <th>Commentaire</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {signalements.map((s) => (
                    <tr key={s.id} className="border-b hover:bg-gray-50">
                      <td className="py-2">{s.categorie}</td>
                      <td>{s.description}</td>
                      <td>
                        <span
                          className={`px-2 py-1 rounded text-xs font-semibold ${getStatusStyle(s.statut)}`}
                        >
                          {s.statut}
                          {s.anonyme ? " (anonyme)" : ""}
                        </span>
                      </td>
                      <td>{s.commentaire || "-"}</td>
                      <td>{formatGmtPlus1(s.date_creation)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


