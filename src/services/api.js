// src/services/api.js
// Utilise une URL absolue pour éviter les 404 côté dev (pas de proxy configuré)
const API = "http://localhost:5000/api";

export function getCurrentUserId() {
  try {
    const raw = localStorage.getItem("oncf_user");
    if (raw) return JSON.parse(raw)?.user_id ?? null;
    const id = localStorage.getItem("userId");
    return id ? Number(id) : null;
  } catch {
    return null;
  }
}

export async function createSignalement({ categorie, description, isAnonymous, file }) {
  const userId = getCurrentUserId();
  let resp;

  if (file) {
    const fd = new FormData();
    fd.append("categorie", categorie);
    fd.append("description", description);
    fd.append("anonyme", isAnonymous ? "true" : "false");
    // IMPORTANT: joindre le fichier
    fd.append("photo", file, file.name || "photo.jpg");
    if (userId != null) fd.append("user_id_for_hash", String(userId));
    if (!isAnonymous && userId != null) fd.append("user_id", String(userId));
    resp = await fetch(`${API}/signalements`, { method: "POST", body: fd });
  } else {
    const payload = { categorie, description, anonyme: !!isAnonymous };
    if (userId != null) payload.user_id_for_hash = userId;
    if (!isAnonymous && userId != null) payload.user_id = userId;

    resp = await fetch(`${API}/signalements`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  try {
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(data?.message || `HTTP ${resp.status}`);
    return data;
  } catch (err) {
    // Si on est offline et que le SW a mis en file => 202
    if (resp && resp.status === 202) {
      return { queued: true };
    }
    throw err;
  }
}

export async function listMySignalements() {
  const userId = getCurrentUserId();
  if (userId == null) return [];
  const res = await fetch(`${API}/my/signalements?user_id=${userId}`);
  const data = await res.json().catch(() => []);
  if (!res.ok) throw new Error(data?.message || "Erreur de chargement");
  return data;
}

// Utilitaire: formate une date au fuseau GMT+1 (décalage fixe +1h)
export function formatGmtPlus1(dateStr) {
  try {
    if (!dateStr) return "";
    // Le backend renvoie "YYYY-MM-DD HH:mm:ss" (UTC). On ajoute +1h à l'affichage.
    const iso = dateStr.replace(" ", "T") + "Z"; // force UTC
    const d = new Date(iso);
    const shifted = new Date(d.getTime() + 60 * 60 * 1000);
    return shifted.toLocaleString();
  } catch {
    return dateStr;
  }
}
