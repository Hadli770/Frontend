// src/pages/UserDashboard.js
import React, { useState } from "react";
import { createSignalement } from "../services/api";
import { useNavigate } from "react-router-dom";

export default function UserDashboard({ onLogout }) {
  const [categorie, setCategorie] = useState("");
  const [description, setDescription] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [anonyme, setAnonyme] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const navigate = useNavigate();

  const handlePhotoChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhotoFile(f);
    setPhotoPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsError(false);
    setMessage("");

    if (!categorie) {
      setIsError(true);
      return setMessage("❌ Choisissez une catégorie");
    }
    if (!description || description.trim().length < 10) {
      setIsError(true);
      return setMessage("❌ Description trop courte (≥ 10 caractères)");
    }

    try {
      await createSignalement({
        categorie,
        description: description.trim(),
        isAnonymous: anonyme,
        file: photoFile,
      });
      setMessage("✅ Signalement envoyé");
      setCategorie("");
      setDescription("");
      setPhotoFile(null);
      setPhotoPreview("");
      setAnonyme(false);
    } catch (err) {
      setIsError(true);
      setMessage("❌ " + (err.message || "Erreur lors de l’envoi"));
    }
  };

  return (
    <div className="min-h-screen bg-cover bg-center relative" style={{ backgroundImage: `url('/background.png')` }}>
      <div className="absolute inset-0 backdrop-blur-[3px] bg-white/20" />
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <img src="/logo-oncf.png" alt="ONCF" className="h-20 w-20 object-contain drop-shadow" />
            <h1 className="text-2xl md:text-3xl font-extrabold text-orange-600 tracking-tight">Mon Espace Utilisateur</h1>
          </div>
          {/* Barre droite */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/historique")}
              className="bg-white text-orange-700 border border-orange-400 px-4 py-2.5 rounded-xl shadow hover:bg-orange-50"
              title="Voir mon historique"
            >
              Historique
            </button>
            <button onClick={onLogout} className="bg-red-600 text-white px-4 py-2.5 rounded-xl shadow hover:bg-red-700">
              Déconnexion
            </button>
          </div>
        </div>

        {/* Formulaire seul */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-9">
            <div className="bg-white/85 backdrop-blur rounded-2xl shadow-xl p-6">
              <h2 className="text-xl font-semibold mb-4">Créer un signalement</h2>
              {message && <p className={`mb-4 font-medium ${isError ? "text-red-600" : "text-green-600"}`}>{message}</p>}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block font-semibold mb-1">Catégorie</label>
                  <select
                    value={categorie}
                    onChange={(e) => setCategorie(e.target.value)}
                    className="w-full border border-gray-300 focus:border-orange-400 focus:ring-2 focus:ring-orange-200 rounded-lg p-2.5"
                    required
                  >
                    <option value="">Sélectionnez une catégorie</option>
                    <option value="Défaut matériel">Défaut matériel</option>
                    <option value="Incident sécurité">Incident sécurité</option>
                    <option value="Fuite">Fuite</option>
                    <option value="Retard">Retard</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <textarea
                  placeholder="Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-gray-300 focus:border-orange-400 focus:ring-2 focus:ring-orange-200 rounded-lg p-3 min-h-[120px]"
                  required
                />

                <div className="flex flex-wrap items-center gap-4">
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" id="photo" />
                  <label
                    htmlFor="photo"
                    className="inline-flex items-center gap-2 bg-orange-600 text-white px-4 py-2.5 rounded-xl cursor-pointer shadow hover:bg-orange-700"
                  >
                    📸 Ajouter une photo
                  </label>

                  <label className="inline-flex items-center gap-2 text-gray-700">
                    <input
                      type="checkbox"
                      checked={anonyme}
                      onChange={(e) => setAnonyme(e.target.checked)}
                      className="h-4 w-4 accent-orange-600"
                    />
                    <span>Soumettre anonymement</span>
                  </label>

                  <button type="submit" className="ml-auto bg-orange-600 text-white px-5 py-2.5 rounded-xl shadow hover:bg-orange-700">
                    Envoyer
                  </button>
                </div>

                {photoPreview && (
                  <div className="pt-2">
                    <img src={photoPreview} alt="Aperçu" className="w-36 h-36 object-cover rounded-xl shadow" />
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* colonne droite libre */}
          <div className="lg:col-span-3" />
        </div>
      </div>
    </div>
  );
}
