import React, { useEffect, useMemo, useState } from 'react';
import Sidebar from './Sidebar';

const BACKEND = 'http://localhost:5000';
const ADMIN_HEADERS = { 'X-API-KEY': 'ma_clef_admin_super_secrete' };

export default function SignalementList({ onLogout }) {
  const [signalements, setSignalements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState(''); // tous | en attente | en cours | traité

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${BACKEND}/api/admin/signalements`, {
          headers: ADMIN_HEADERS,
        });
        const data = await res.json();
        setSignalements(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // petite mise en forme de date
  const fmt = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString() : '—');

  // recherche + filtre
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return signalements.filter((s) => {
      const okStatut = statut ? s.statut === statut : true;
      const okQuery =
        !needle ||
        (s.categorie || '').toLowerCase().includes(needle) ||
        (s.description || '').toLowerCase().includes(needle);
      return okStatut && okQuery;
    });
  }, [signalements, q, statut]);

  // stats rapides
  const counters = useMemo(() => {
    const total = signalements.length;
    const enAttente = signalements.filter((s) => s.statut === 'en attente').length;
    const enCours = signalements.filter((s) => s.statut === 'en cours').length;
    const traites = signalements.filter((s) => s.statut === 'traité').length;
    return { total, enAttente, enCours, traites };
  }, [signalements]);

  const statusBadge = (value) => {
    const map = {
      'en attente': 'bg-amber-100 text-amber-700 ring-1 ring-amber-200',
      'en cours': 'bg-blue-100 text-blue-700 ring-1 ring-blue-200',
      'traité': 'bg-green-100 text-green-700 ring-1 ring-green-200',
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${map[value] || 'bg-gray-100 text-gray-700 ring-1 ring-gray-200'}`}>
        {value}
      </span>
    );
  };

  const CategoryPill = ({ children }) => (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 ring-1 ring-slate-200">
      {children}
    </span>
  );

  return (
    <div className="min-h-screen flex bg-gray-50">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 p-6">
        {/* Titre + actions */}
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h2 className="text-3xl font-bold tracking-tight">Liste des signalements</h2>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <input
                type="search"
                placeholder="Rechercher (catégorie, description)…"
                className="w-72 max-w-full rounded-lg border border-gray-300 bg-white px-3 py-2 pl-9 text-sm outline-none focus:ring-2 focus:ring-orange-300"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <svg className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-gray-400"
                   xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path fillRule="evenodd"
                      d="M10 3.75a6.25 6.25 0 104.88 10.19l3.09 3.09a.75.75 0 101.06-1.06l-3.09-3.09A6.25 6.25 0 0010 3.75zM5.5 10a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0z"
                      clipRule="evenodd" />
              </svg>
            </div>

            <select
              value={statut}
              onChange={(e) => setStatut(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-300"
            >
              <option value="">Tous les statuts</option>
              <option value="en attente">En attente</option>
              <option value="en cours">En cours</option>
              <option value="traité">Traité</option>
            </select>
          </div>
        </div>

        {/* Compteurs */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CounterCard title="Total" value={counters.total} color="from-blue-500 to-blue-600" />
          <CounterCard title="En attente" value={counters.enAttente} color="from-amber-500 to-amber-600" />
          <CounterCard title="En cours" value={counters.enCours} color="from-sky-500 to-sky-600" />
          <CounterCard title="Traités" value={counters.traites} color="from-green-500 to-green-600" />
        </div>

        {/* Tableau */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-gray-50 text-gray-700">
                <tr className="border-b">
                  <Th>Catégorie</Th>
                  <Th>Description</Th>
                  <Th>Statut</Th>
                  <Th>Date</Th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {loading && (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <Td><Skeleton w="w-24" /></Td>
                      <Td><Skeleton w="w-72" /></Td>
                      <Td><Skeleton w="w-16" /></Td>
                      <Td><Skeleton w="w-28" /></Td>
                    </tr>
                  ))
                )}

                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-gray-500">
                      Aucun signalement trouvé.
                    </td>
                  </tr>
                )}

                {!loading && filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-orange-50/40">
                    <Td><CategoryPill>{s.categorie}</CategoryPill></Td>
                    <Td>
                      <p className="max-w-[46rem] truncate" title={s.description}>
                        {s.description}
                      </p>
                    </Td>
                    <Td>{statusBadge(s.statut)}</Td>
                    <Td className="whitespace-nowrap">{fmt(s.date_creation)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}

/* ——— Petits composants UI ——— */

function CounterCard({ title, value, color = 'from-slate-500 to-slate-600' }) {
  return (
    <div className={`rounded-2xl p-5 text-white shadow-lg bg-gradient-to-r ${color}`}>
      <div className="text-sm/5 opacity-90">{title}</div>
      <div className="mt-1 text-4xl font-extrabold">{value}</div>
    </div>
  );
}

function Th({ children }) {
  return (
    <th className="px-4 py-3 font-semibold tracking-wide">
      {children}
    </th>
  );
}

function Td({ children, className = '' }) {
  return <td className={`px-4 py-3 align-top ${className}`}>{children}</td>;
}

function Skeleton({ w = 'w-24' }) {
  return <div className={`${w} h-3 rounded bg-gray-200`} />;
}
