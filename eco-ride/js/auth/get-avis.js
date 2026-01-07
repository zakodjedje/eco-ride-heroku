// /js/auth/get-avis.js (D.A simplifiée)
console.log("[avis] get-avis.js chargé");
const API_BASE = "http://localhost:8000";

async function initAvis() {
  const elTripRef = document.getElementById("tripRef");
  const elList    = document.getElementById("avis-list");
  const elMsg     = document.getElementById("msg");

  if (!elTripRef || !elList || !elMsg) {
    console.error("❌ Éléments manquants dans la page");
    return;
  }

  // Récupérer ref depuis URL si dispo
  const refFromUrl = new URLSearchParams(location.search).get("ref");
  if (refFromUrl) elTripRef.value = refFromUrl;

  const tripRef = (elTripRef.value || "").trim();
  if (!tripRef) { elMsg.textContent = "Référence trajet manquante."; return; }

  elMsg.textContent = "Chargement…";

  try {
    const res  = await fetch(`${API_BASE}/get-avis.php?tripRef=${encodeURIComponent(tripRef)}`);
    const data = await res.json();
    console.log("[avis] réponse API", data);

    if (!data.success) {
      elMsg.textContent = "Erreur: " + (data.error || "inconnue");
      return;
    }

    elList.innerHTML = "";
    const items = data.items || [];
    if (!items.length) { elMsg.textContent = "Aucun avis pour ce trajet."; return; }

    elMsg.textContent = `${items.length} avis`;
    items.forEach(a => {
      const li = document.createElement("li");
      li.textContent = `${a.note}/5 - ${a.commentaire}`;
      elList.appendChild(li);
    });
  } catch (e) {
    console.error(e);
    elMsg.textContent = "Erreur réseau.";
  }
}

// 👉 Important en SPA : exécuter tout de suite si le DOM est déjà prêt
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAvis);
} else {
  initAvis();
}

// 👉 Et si on navigue via l’historique (SPA), rejouer l’init
window.addEventListener("popstate", initAvis);
