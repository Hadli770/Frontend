// src/pages/UsersPage.js
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from './Sidebar';
import { formatGmtPlus1 } from '../services/api';

const BACKEND = 'http://localhost:5000';
const ADMIN_HEADERS = { 'X-API-KEY': 'ma_clef_admin_super_secrete' };

export default function UsersPage({ onLogout }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [sortBy, setSortBy] = useState('signalements');
  const [sortDir, setSortDir] = useState('desc');

  const [openUser, setOpenUser] = useState(null);
  const [userSignals, setUserSignals] = useState([]);
  const [loadingSignals, setLoadingSignals] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND}/api/admin/users`, { headers: ADMIN_HEADERS });
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setPreviewUrl(null);
        setOpenUser(null);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  const filtered = useMemo(() => {
    let list = rows;
    if (q.trim()) {
      const needle = q.toLowerCase();
      list = list.filter((u) =>
        (u.nom || '').toLowerCase().includes(needle) ||
        (u.email || '').toLowerCase().includes(needle)
      );
    }
    const dir = sortDir === 'asc' ? 1 : -1;
    list = [...list].sort((a, b) => {
      if (sortBy === 'nom') return (a.nom || '').localeCompare(b.nom || '') * dir;
      return ((a.signalementsCount || 0) - (b.signalementsCount || 0)) * dir;
    });
    return list;
  }, [rows, q, sortBy, sortDir]);

  const stats = useMemo(() => {
    const identified = rows.filter((r) => typeof r.id === 'number');
    const total = identified.length;
    const anonymes = rows.filter((r) => typeof r.id === 'string' && r.id.startsWith('anon-')).length;
    const actifs = identified.filter((r) => (r.signalementsCount || 0) > 0).length;
    return { total, anonymes, actifs };
  }, [rows]);

  const toggleSort = (col) => {
    if (sortBy !== col) { setSortBy(col); setSortDir('desc'); return; }
    setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
  };

  const openIdentifiedModal = async (user) => {
    setOpenUser(user);
    setUserSignals([]);
    setLoadingSignals(true);
    try {
      const res = await fetch(`${BACKEND}/api/signalements/${user.id}`);
      const data = await res.json();
      setUserSignals(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setUserSignals([]);
    } finally {
      setLoadingSignals(false);
    }
  };

  const openAnonymousModal = async (pseudo) => {
    // pseudo.id = "anon-<hash>" ou "anon-<sigId>" -> backend gère les deux
    const token = String(pseudo.id).slice(5);
    setOpenUser(pseudo);
    setUserSignals([]);
    setLoadingSignals(true);
    try {
      const res = await fetch(`${BACKEND}/api/admin/anonymous/${token}`, { headers: ADMIN_HEADERS });
      const data = await res.json();
      setUserSignals(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setUserSignals([]);
    } finally {
      setLoadingSignals(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-100">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight text-orange-700">Utilisateurs</h1>
          <input
            type="search"
            placeholder="Rechercher par nom ou email…"
            className="w-72 max-w-full border border-orange-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-300 bg-white"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="Total utilisateurs (hors Anonyme)" value={stats.total} />
          <StatCard title="Signalements anonymes (entrées)" value={stats.anonymes} accent />
          <StatCard title="Utilisateurs actifs" value={stats.actifs} />
        </div>

        <div className="bg-white/90 backdrop-blur rounded-2xl shadow-xl border border-orange-100">
          <div className="overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-orange-50 text-orange-800 border-b border-orange-100">
                <tr>
                  <ThButton active={sortBy === 'nom'} dir={sortDir} onClick={() => toggleSort('nom')}>Nom</ThButton>
                  <th className="px-4 py-3">Email</th>
                  <ThButton className="text-right" active={sortBy === 'signalements'} dir={sortDir} onClick={() => toggleSort('signalements')}>
                    # Signalements
                  </ThButton>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-t">
                      <td className="px-4 py-3"><Skeleton w="w-40" /></td>
                      <td className="px-4 py-3"><Skeleton w="w-56" /></td>
                      <td className="px-4 py-3 text-right"><Skeleton w="w-40 ml-auto" /></td>
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr className="border-t">
                    <td className="px-4 py-10 text-center text-gray-500" colSpan={3}>Aucun résultat.</td>
                  </tr>
                ) : (
                  filtered.map((u, idx) => (
                    <tr key={idx} className="border-t hover:bg-orange-50/40 transition-colors">
                      <td className="px-4 py-3 font-medium">
                        {typeof u.id === 'string' && u.id.startsWith('anon-') ? (
                          <span className="inline-flex items-center gap-2">
                            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-orange-500"></span>
                            {u.nom}
                          </span>
                        ) : (u.nom || '—')}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{u.email || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-3">
                          <Badge value={u.signalementsCount ?? 0} />
                          {typeof u.id === 'string' && u.id.startsWith('anon-') ? (
                            <button className="px-3 py-1.5 rounded-lg bg-orange-600 text-white hover:bg-orange-700"
                              onClick={() => openAnonymousModal(u)}>
                              Voir
                            </button>
                          ) : (
                            <button className="px-3 py-1.5 rounded-lg bg-orange-600 text-white hover:bg-orange-700"
                              onClick={() => openIdentifiedModal(u)}>
                              Voir
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Modal */}
      {openUser && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setOpenUser(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <div className="font-semibold">
                  {typeof openUser.id === 'string' && openUser.id.startsWith('anon-') ? 'Signalement anonyme' : 'Signalements de '}
                  {!(typeof openUser.id === 'string' && openUser.id.startsWith('anon-')) && <span className="text-orange-600">{openUser.nom}</span>}
                </div>
                <div className="text-xs text-gray-500">{openUser.email || '-'}</div>
              </div>
              <button className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300" onClick={() => setOpenUser(null)}>Fermer</button>
            </div>

            <div className="p-4 overflow-auto">
              {loadingSignals ? (
                <div className="text-gray-500">Chargement…</div>
              ) : userSignals.length === 0 ? (
                <div className="text-gray-500">Aucun signalement.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-gray-700 border-b">
                    <tr>
                      <th className="py-2">Photo</th>
                      <th className="py-2">Catégorie</th>
                      <th>Description</th>
                      <th>Statut</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userSignals.map((s) => {
                      const img = s.photo_url ? (s.photo_url.startsWith('http') ? s.photo_url : `${BACKEND}${s.photo_url}`) : null;
                      return (
                        <tr key={s.id} className="border-b align-top">
                          <td className="py-2">{img ? <img src={img} alt="" className="h-14 w-14 object-cover rounded mx-auto" /> : '-'}</td>
                          <td className="py-2">{s.categorie}</td>
                          <td className="pr-2">{s.description}</td>
                          <td className="whitespace-nowrap">{s.statut}</td>
                          <td className="whitespace-nowrap">{formatGmtPlus1(s.date_creation)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setPreviewUrl(null)}>
          <div className="bg-white rounded-2xl shadow-2xl p-3 max-w-5xl w-full max-h-[90vh] flex flex-col items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <div className="w-full flex-1 flex items-center justify-center">
              <img src={previewUrl} alt="Aperçu" className="max-h-[75vh] max-w-full object-contain" />
            </div>
            <div className="flex gap-3 justify-end w-full mt-3">
              <a href={previewUrl} target="_blank" rel="noreferrer" className="px-3 py-1 text-sm rounded bg-gray-200 hover:bg-gray-300">Ouvrir dans un onglet</a>
              <button onClick={() => setPreviewUrl(null)} className="px-3 py-1 text-sm rounded bg-orange-600 text-white hover:bg-orange-700">Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* --- UI helpers --- */
function StatCard({ title, value, accent = false }) {
  return (
    <div className={`rounded-2xl border bg-white p-5 shadow-sm ${accent ? 'ring-1 ring-orange-200' : ''}`}>
      <div className="text-sm text-gray-500">{title}</div>
      <div className={`mt-1 text-3xl font-extrabold ${accent ? 'text-orange-600' : 'text-gray-900'}`}>{value}</div>
    </div>
  );
}
function Badge({ value }) {
  const tone = value === 0 ? 'bg-gray-100 text-gray-700' : value < 5 ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{value}</span>;
}
function ThButton({ children, active, dir, className = '', onClick }) {
  return (
    <th className={`px-4 py-3 ${className}`}>
      <button type="button" onClick={onClick} className={`inline-flex items-center gap-1 ${active ? 'text-orange-700' : 'text-gray-700'} hover:underline`}>
        {children}
        <svg width="10" height="10" viewBox="0 0 20 20" className="opacity-70">
          {dir === 'asc' ? <path d="M10 5l5 7H5l5-7z" fill="currentColor" /> : <path d="M10 15l-5-7h10l-5 7z" fill="currentColor" />}
        </svg>
      </button>
    </th>
  );
}
function Skeleton({ w = 'w-24' }) {
  return <div className={`${w} h-3 rounded bg-gray-200 animate-pulse`} />;
}
