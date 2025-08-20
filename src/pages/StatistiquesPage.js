// src/pages/StatistiquesPage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import Sidebar from './Sidebar';
import { FaClipboardList, FaCheckCircle, FaClock, FaExclamationTriangle } from 'react-icons/fa';

import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  Title,
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend, Title);

const BACKEND = 'http://localhost:5000';
const ADMIN_HEADERS = { 'X-API-KEY': 'ma_clef_admin_super_secrete' };

export default function StatistiquesPage({ onLogout }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, resolus: 0, enAttente: 0, critiques: 0 });
  const [repartition, setRepartition] = useState({}); // { cat: count }

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${BACKEND}/api/statistiques`, { headers: ADMIN_HEADERS });
        const data = await res.json();
        setStats({
          total: data.signalementsTotal ?? 0,
          resolus: data.resolus ?? 0,
          enAttente: data.enAttente ?? 0,
          critiques: data.critiques ?? 0,
        });
        setRepartition(data.repartitionParType || {});
      } catch (e) {
        console.error('Erreur stats:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ordre et couleurs fixes (match backend)
  const CAT_ORDER = ['Défaut matériel', 'Incident sécurité', 'Fuite', 'Retard', 'Autre'];
  const COLORS = {
    'Défaut matériel': '#10B981', // vert
    'Incident sécurité': '#EF4444', // rouge
    'Fuite': '#F59E0B', // jaune
    'Retard': '#6B7280', // gris
    'Autre': '#3B82F6', // bleu
  };

  const labels = useMemo(() => CAT_ORDER.filter((c) => c in repartition), [repartition]);
  const values = useMemo(() => labels.map((c) => repartition[c] ?? 0), [labels, repartition]);
  const totalTypes = useMemo(() => values.reduce((a, b) => a + b, 0), [values]);

  const pieData = useMemo(() => ({
    labels,
    datasets: [
      {
        label: 'Répartition par type',
        data: values,
        backgroundColor: labels.map((l) => COLORS[l]),
        borderWidth: 0,
      },
    ],
  }), [labels, values]);

  const pieOptions = {
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }, // on montre notre propre légende custom à droite
      title: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const v = ctx.raw ?? 0;
            const pct = totalTypes ? Math.round((v * 100) / totalTypes) : 0;
            return ` ${ctx.label}: ${v} (${pct}%)`;
          },
        },
      },
    },
    cutout: '55%', // donut
  };

  const cards = [
    { label: 'Total des signalements', value: stats.total, icon: <FaClipboardList className="text-white text-3xl" />, color: 'bg-blue-500' },
    { label: 'Signalements résolus', value: stats.resolus, icon: <FaCheckCircle className="text-white text-3xl" />, color: 'bg-green-500' },
    { label: 'Signalements en attente', value: stats.enAttente, icon: <FaClock className="text-white text-3xl" />, color: 'bg-yellow-500' },
    { label: 'Incidents critiques', value: stats.critiques, icon: <FaExclamationTriangle className="text-white text-3xl" />, color: 'bg-red-500' },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 p-6">
        <h1 className="text-3xl font-bold mb-8 flex items-center gap-2">
          📊 Statistiques générales
        </h1>

        {/* Cartes */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 rounded-lg bg-gray-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {cards.map((c, i) => (
              <div key={i} className={`flex items-center p-5 rounded-lg shadow-lg text-white ${c.color}`}>
                <div className="mr-4">{c.icon}</div>
                <div>
                  <p className="text-sm opacity-90">{c.label}</p>
                  <p className="text-3xl font-extrabold leading-tight">{c.value}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Donut + Légende droite (compact) */}
        {!loading && totalTypes > 0 && (
          <div className="bg-white rounded-xl shadow p-4 md:p-6 max-w-5xl">
            <h2 className="text-xl font-semibold mb-4">Répartition par type</h2>

            <div className="grid md:grid-cols-2 gap-6 items-center">
              {/* Donut compact : fixe une petite hauteur */}
              <div className="h-[280px] md:h-[300px]">
                <Pie data={pieData} options={pieOptions} />
              </div>

              {/* Légende custom + pourcentages */}
              <ul className="space-y-3">
                {labels.map((label) => {
                  const v = repartition[label] ?? 0;
                  const pct = totalTypes ? Math.round((v * 100) / totalTypes) : 0;
                  return (
                    <li key={label} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span
                          className="inline-block h-3.5 w-3.5 rounded-sm"
                          style={{ backgroundColor: COLORS[label] }}
                        />
                        <span className="text-gray-700">{label}</span>
                      </div>
                      <div className="text-sm tabular-nums text-gray-600">
                        <span className="font-medium text-gray-900 mr-2">{v}</span>
                        <span>({pct}%)</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {/* Cas aucun data */}
        {!loading && totalTypes === 0 && (
          <div className="bg-white rounded-xl shadow p-8 text-center text-gray-500">
            Aucune donnée de répartition à afficher.
          </div>
        )}
      </main>
    </div>
  );
}
