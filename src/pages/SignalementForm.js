import React, { useState, useEffect, useCallback } from 'react';

export default function SignalementForm({ onLogout }) {
  const [categorie, setCategorie] = useState('');
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState(null); // Fichier photo
  const [photoPreview, setPhotoPreview] = useState(''); // Aperçu photo
  const [anonyme, setAnonyme] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const userId = localStorage.getItem('userId'); // Identifiant utilisateur

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    // Validation des champs
    if (!categorie) {
      setMessage('❌ Choisissez une catégorie');
      setLoading(false);
      return;
    }
    if (!description || description.trim().length < 10) {
      setMessage('❌ Description trop courte (≥ 10 caractères)');
      setLoading(false);
      return;
    }

    // Préparation des données à envoyer
    const payload = {
      categorie,
      description,
      anonyme, // Si anonyme est activé ou non
    };

    // Si ce n'est pas anonyme, on ajoute l'ID utilisateur
    if (!anonyme) {
      payload.user_id = userId;
    }

    try {
      const res = await fetch('http://localhost:5000/api/signalements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // En-tête pour envoyer du JSON
        },
        body: JSON.stringify(payload), // Conversion de l'objet en JSON
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage('❌ ' + (data.message || 'Erreur lors de l’envoi'));
        setLoading(false);
        return;
      }

      setMessage('✅ Signalement envoyé');
      // Réinitialisation du formulaire
      setCategorie('');
      setDescription('');
      setPhotoFile(null);
      setPhotoPreview('');
      setAnonyme(false);
    } catch (err) {
      setMessage('❌ Erreur lors de l’envoi du signalement');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Catégorie</label>
          <select value={categorie} onChange={(e) => setCategorie(e.target.value)} required>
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
          required
        />

        {/* Photo file upload */}
        <div>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setPhotoFile(e.target.files[0])}
          />
          {photoPreview && <img src={photoPreview} alt="Aperçu" />}
        </div>

        <div>
          <label>
            <input
              type="checkbox"
              checked={anonyme}
              onChange={(e) => setAnonyme(e.target.checked)}
            />
            Soumettre anonymement
          </label>
        </div>

        <button type="submit" disabled={loading}>Envoyer</button>
      </form>

      {message && <div>{message}</div>}
    </div>
  );
}
// src/pages/SignalementForm.js
import React, { useEffect, useState } from "react";
import { createSignalement, listMySignalements } from "../services/api";

export default function SignalementForm() {
  const [categorie, setCategorie] = useState("Défaut matériel");
  const [description, setDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [historique, setHistorique] = useState([]);

  async function refreshHistorique() {
    try {
      const items = await listMySignalements();
      setHistorique(items);
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    refreshHistorique();
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setOk("");

    try {
      await createSignalement({ categorie, description, isAnonymous, file });
      setOk("Signalement créé.");
      setDescription("");
      setFile(null);
      setIsAnonymous(false);
      await refreshHistorique();
    } catch (err) {
      setError(err.message || "Erreur inconnue");
    }
  }

  return (
    <div>
      <form onSubmit={onSubmit}>
        {error && <div style={{color: "red"}}>✖ {error}</div>}
        {ok && <div style={{color: "green"}}>✔ {ok}</div>}

        <label>Catégorie</label>
        <select value={categorie} onChange={(e)=>setCategorie(e.target.value)}>
          <option>Défaut matériel</option>
          <option>Incident sécurité</option>
          <option>Propreté</option>
          <option>Autre</option>
        </select>

        <label>Description</label>
        <textarea value={description} onChange={(e)=>setDescription(e.target.value)} />

        <div>
          <label>
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e)=>setIsAnonymous(e.target.checked)}
            />
            &nbsp;Soumettre anonymement
          </label>
        </div>

        <div>
          <label>Ajouter une photo</label>
          <input type="file" accept="image/*" onChange={(e)=>setFile(e.target.files?.[0] || null)} />
        </div>

        <button type="submit">Envoyer</button>
      </form>

      <h3>Historique de mes signalements</h3>
      {historique.length === 0 ? (
        <p>Aucun signalement trouvé.</p>
      ) : (
        <ul>
          {historique.map((s) => (
            <li key={s.id}>
              <strong>{s.categorie}</strong> — {s.description} — {s.statut} — {s.date_creation}
              {s.anonyme ? " (anonyme)" : ""}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
