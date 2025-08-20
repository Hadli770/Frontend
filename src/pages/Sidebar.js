import React from 'react';
import { Link } from 'react-router-dom';

export default function Sidebar({ onLogout }) {
  return (
    <aside className="w-64 bg-gray-800 text-white p-6">
      {/* ✅ Logo ONCF centré et agrandi */}
      <div className="flex justify-center mb-4">
        <img src="/logo-oncf.png" alt="Logo ONCF" className="h-28 w-28" />
      </div>

      <h2 className="text-xl font-bold mb-6 text-center"></h2>

      <ul className="space-y-4">
        <li><Link to="/" className="hover:text-red-400">Tableau de bord</Link></li>
        <li><Link to="/signalements" className="hover:text-red-400">Signalements</Link></li>
        <li><Link to="/statistiques" className="hover:text-red-400">Statistiques</Link></li>
        <li><Link to="/utilisateurs" className="hover:text-red-400">Utilisateurs</Link></li>
      </ul>

      <button
        onClick={onLogout}
        className="mt-10 bg-red-600 hover:bg-red-700 px-4 py-2 rounded w-full"
      >
        Déconnexion
      </button>
    </aside>
  );
}
