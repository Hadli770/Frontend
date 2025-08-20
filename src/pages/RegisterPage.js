import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (motDePasse !== confirm) {
      setMessage({ type: 'error', text: 'Les mots de passe ne correspondent pas.' });
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('http://localhost:5000/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nom, email, mot_de_passe: motDePasse }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: '✅ Inscription réussie ! Redirection...' });
        setTimeout(() => navigate('/auth'), 1200);
      } else {
        setMessage({ type: 'error', text: data.message || 'Erreur lors de l’inscription.' });
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Erreur réseau. Réessayez.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF4E9] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        {/* Logo + titre */}
        <div className="flex flex-col items-center mb-6">
          <img src="/logo-oncf.png" alt="ONCF" className="h-24 w-auto mb-3" /> {/* Logo agrandi */}
          <h1 className="text-2xl font-bold text-gray-800">Inscription Utilisateur</h1>
          <p className="text-sm text-gray-500 mt-1">
            Créez votre compte pour signaler et suivre vos incidents.
          </p>
        </div>

        {/* Message */}
        {message.text && (
          <div
            className={`mb-4 text-sm rounded-lg px-3 py-2 ${
              message.type === 'error'
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-green-50 text-green-700 border border-green-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Formulaire */}
        <form onSubmit={handleRegister} className="space-y-3">
          <input
            type="text"
            placeholder="Nom complet"
            className="w-full rounded-lg border border-orange-300 focus:ring-2 focus:ring-orange-200 focus:border-orange-400 p-3 outline-none"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            required
          />

          <input
            type="email"
            placeholder="Email professionnel"
            className="w-full rounded-lg border border-orange-300 focus:ring-2 focus:ring-orange-200 focus:border-orange-400 p-3 outline-none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Mot de passe"
            className="w-full rounded-lg border border-orange-300 focus:ring-2 focus:ring-orange-200 focus:border-orange-400 p-3 outline-none"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Confirmer le mot de passe"
            className="w-full rounded-lg border border-orange-300 focus:ring-2 focus:ring-orange-200 focus:border-orange-400 p-3 outline-none"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg py-3 shadow active:scale-[0.99] transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Création…' : "S'inscrire"}
          </button>
        </form>

        {/* Lien connexion */}
        <div className="text-center mt-5 text-sm text-gray-700">
          Déjà un compte ?{' '}
          <Link to="/auth" className="text-orange-600 hover:underline">
            Connexion
          </Link>
        </div>
      </div>
    </div>
  );
}
