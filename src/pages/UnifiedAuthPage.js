import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function UnifiedAuthPage({ onAdminLogin, onUserLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  // Si hors-ligne mais session déjà existante → entrer directement
  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const userId = localStorage.getItem('userId');
      if (!navigator.onLine) {
        if (token) {
          onAdminLogin();
          navigate('/dashboard-admin');
          return;
        }
        if (userId) {
          onUserLogin();
          navigate('/dashboard-user');
        }
      }
    } catch {}
  }, [navigate, onAdminLogin, onUserLogin]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage('');

    // Hors ligne: empêcher une première connexion, mais permettre l'accès si session enregistrée
    if (!navigator.onLine) {
      const token = localStorage.getItem('token');
      const userId = localStorage.getItem('userId');
      if (email === 'admin' && token) {
        onAdminLogin();
        navigate('/dashboard-admin');
        return;
      }
      if (userId) {
        onUserLogin();
        navigate('/dashboard-user');
        return;
      }
      setMessage('❌ Pas de connexion réseau. Connectez-vous une première fois en ligne.');
      return;
    }

    if (email === 'admin' && password === 'oncftrain') {
      localStorage.setItem('token', 'admin-token');
      onAdminLogin();
      navigate('/dashboard-admin');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, mot_de_passe: password }),
      });

      const data = await res.json();
      if (res.ok && data.user_id) {
        localStorage.setItem('userId', data.user_id);
        onUserLogin();
        navigate('/dashboard-user');
      } else {
        setMessage(`❌ ${data.message || 'Identifiants incorrects'}`);
      }
    } catch (err) {
      console.error(err);
      setMessage('❌ Erreur de connexion au serveur');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-orange-50">
      <form onSubmit={handleLogin} className="bg-white p-8 rounded shadow-lg w-96 text-center">
        {/* ✅ Logo bien centré */}
        <div className="flex justify-center">
          <img src="/logo-oncf.png" alt="ONCF" className="h-32 w-32 mb-6" />
        </div>

        {message && <p className="mb-4 text-red-600 font-semibold">{message}</p>}

        <input
          type="text"
          placeholder="Email ou admin"
          className="w-full border border-orange-300 focus:ring-2 focus:ring-orange-500 p-2 mb-4 rounded"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Mot de passe"
          className="w-full border border-orange-300 focus:ring-2 focus:ring-orange-500 p-2 mb-4 rounded"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button
          type="submit"
          className="w-full bg-orange-600 text-white py-2 rounded hover:bg-orange-700 transition"
        >
          Se connecter
        </button>

        {/* Accès hors-ligne si une session existe déjà */}
        <button
          type="button"
          className="w-full mt-3 bg-gray-100 text-gray-800 py-2 rounded hover:bg-gray-200 transition"
          onClick={() => {
            const token = localStorage.getItem('token');
            const userId = localStorage.getItem('userId');
            if (email === 'admin' && token) {
              onAdminLogin();
              navigate('/dashboard-admin');
              return;
            }
            if (userId) {
              onUserLogin();
              navigate('/dashboard-user');
            } else {
              setMessage('❌ Mode hors-ligne: aucune session mémorisée. Faites une première connexion en ligne.');
            }
          }}
        >
          Utiliser hors ligne
        </button>

        <p className="mt-4 text-center text-sm text-gray-600">
          Pas encore inscrit ?{' '}
          <Link to="/register" className="text-orange-600 underline hover:text-orange-800">
            Créer un compte
          </Link>
        </p>
      </form>
    </div>
  );
}
