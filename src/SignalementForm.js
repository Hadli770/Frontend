// src/pages/SignalementForm.js
import React, { useEffect, useMemo, useState } from 'react';
import Sidebar from './Sidebar';
import { BACKEND, postJSON, getUserHistory } from '../services/api';

export default function SignalementForm({ onLogout }) {
  const [categorie, setCategorie] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [anonyme, setAnonyme] = useState(false);

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Historique
  const [history, setHistory] = useState([]);

  // userId depuis le localStorage
  const userId = useMemo(() => {
    const raw = localStorage.getItem('userId');
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : null;
  }, []);

  // Charger l’historique uniquement si userId valide
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!userId) {               // pas connecté → pas d’appel backend
        setHistory([]);
        return;
      }
      try {
        const items = await getUserHistory(userId); // GET /api/user/signalements/<id>
        if (mounted) setHistory(Array.isArray(items) ? items : []);
      } catch (e) {
        console.warn('getUserHistory failed:', e.message);
        if (mounted) setHistory([]);  // ne spamme pas l’UI avec une erreur
      }
    })();
    return () => { mounted = false; };
  }, [userId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    const payload = {
      categorie,
      description,
      photo_url: photoUrl || null,
      anonyme: Boolean(anonyme),
    };

    // Si non anonyme → user_id requis
    if (!payload.anonyme) {
      if (!userId) {
        setLoading(false);
        setMessage('❌ Vous devez être connecté pour envoyer un signalement non anonyme.');
        return;
      }
      payload.user_id = userId;
    }

    try {
      await postJSON('/api/signalements', payload); // POST JSON correct
      setMessage('✅ Signalement envoyé');

      // reset form
      setCategorie('');
      setDescription('');
      setPhotoUrl('');
      setAnonyme(false);

      // Recharge l’historique si connecté
      if (userId) {
        const items = await getUserHistory(userId);
        setHistory(Array.isArray(items) ? items : []);
      }
    } catch (err) {
      console.error('POST /api/signalements failed:', err);
      setMessage('❌ Erreur lors de l’envoi du signalement : ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fmt = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString() : '—');

  return (
    <div className="min-h-screen flex">
      <Sidebar onLogout={onLogout} />
      <main className="flex-1 bg-gray-100 p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="bg-white p-6 rounded shadow">
            <h2 className="text-xl font-semibold mb-4">Créer un signalement</h2>
            {message && (
              <p className={`mb-4 ${message.startsWith('✅') ? 'text-green-700' : 'text-red-700'}`}>
                {message}
              </p>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Catégorie"
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                className="w-full border p-2 rounded"
                required
              />
              <textarea
                placeholder="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border p-2 rounded"
                required
              />
              <input
                type="url"
                placeholder="URL de la photo (optionnel)"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                className="w-full border p-2 rounded"
              />
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={anonyme}
                  onChange={(e) => setAnonyme(e.target.checked)}
                />
                <span>Soumettre anonymement</span>
              </label>
              <button
                type="submit"
                disabled={loading}
                className="bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700 disabled:opacity-60"
              >
                {loading ? 'Envoi…' : 'Envoyer'}
              </button>
            </form>
          </div>

          {/* Historique (affiché seulement si connecté) */}
          {userId && (
            <div className="bg-white p-6 rounded shadow">
              <h3 className="text-lg font-semibold mb-3">Mon historique</h3>
              {history.length === 0 ? (
                <div className="text-gray-500">Aucun signalement pour le moment.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b">
                      <tr>
                        <th className="py-2 text-left">Catégorie</th>
                        <th className="py-2 text-left">Description</th>
                        <th className="py-2 text-left">Statut</th>
                        <th className="py-2 text-left">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((s) => (
                        <tr key={s.id} className="border-b">
                          <td className="py-2">{s.categorie}</td>
                          <td className="py-2">{s.description}</td>
                          <td className="py-2 whitespace-nowrap">{s.statut}</td>
                          <td className="py-2 whitespace-nowrap">{fmt(s.date_creation)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
