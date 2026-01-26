export function initCovoiturage() {
  console.log("✅ JS covoiturage initialisé");

  const form = document.getElementById("form-covoiturage");
  const msg  = document.getElementById("covoit-msg");

  if (!form) {
    console.error("❌ Formulaire non trouvé !");
    return;
  }

  // --- RECHERCHE (corrigée) ---
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const depart = document.getElementById("PseudoInput").value.trim();
    const arrivee = document.getElementById("arrivéInput").value.trim();
    const date = document.getElementById("dateInput").value;
    const roleSel = document.getElementById("role").value;     // "user" ou "driver"
    const filterType = document.getElementById("filterType").value;

    // ✅ mappe "user" -> "rider" (le back attend rider/driver)
    const role = roleSel === "driver" ? "driver" : "rider";

    if (!depart || !arrivee || !date) {
      if (msg) msg.textContent = "❌ Remplis départ, arrivée et date.";
      return;
    }

    if (msg) msg.textContent = "🔎 Recherche en cours…";

    try {
      const res = await fetch(`${API_BASE}/search-covoiturage.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ depart, arrivee, date, role, filterType })
      });

      const data = await res.json();

      if (data.notConnected) {
  window.location.href = data.redirect || "/signin";
  return;
}
      console.log("📦 Réponse du serveur :", data);
      


      


      if (!data.success) {
        // ❌ aucun résultat / message d’erreur back
        if (msg) msg.textContent = data.message || "❌ Aucun chauffeur disponible pour ce trajet.";
        return;
      }

      // ✅ on affiche le nombre réel retourné par le back (pas de succès en dur)
      const items = Array.isArray(data.items) ? data.items : [];
      if (items.length === 0) {
        if (msg) msg.textContent = "❌ Aucun chauffeur disponible pour ce trajet.";
        return;
      }

      if (msg) msg.textContent = `✅ ${items.length} offre(s) chauffeur trouvée(s).`;
      // (option) tu peux rediriger ici SEULEMENT si items.length > 0 :
      // window.location.href = "selectcovoit";

    } catch (err) {
      console.error("❌ Erreur fetch :", err);
      if (msg) msg.textContent = "❌ Erreur serveur.";
    }
  });

  // --- PUBLICATION DEMANDE RIDER ---
const btnPublish = document.getElementById("btn-publier-demande");
 btnPublish.addEventListener("click", async (e) => {
  e.preventDefault(); // ✅ évite que le form submit en même temps
  const role = document.getElementById("role").value;
  const depart = document.getElementById("PseudoInput").value.trim();
  const arrivee = document.getElementById("arrivéInput").value.trim();
  const date = document.getElementById("dateInput").value;
  const timeEl = document.getElementById("timeInput");
  const prix = document.getElementById("prixInput").value.trim();
  const time = timeEl ? timeEl.value : "";
  const dateHeure = makeDateHeure(date, time);

  if (!depart || !arrivee || !dateHeure) {
    if (msg) msg.textContent = "❌ Remplis départ, arrivée, date et heure.";
    return;
  }

  if (msg) msg.textContent = "Envoi…";

  try {
const role = document.getElementById("role").value;
console.log("✅ ROLE choisi au clic :", role);


    const fd = new FormData();
    fd.append("role", role);
    fd.append("depart", depart);
    fd.append("arrivee", arrivee);
    fd.append("date_heure", dateHeure); // ✅ BON NOM
    fd.append("prix", prix);             // ✅ OBLIGATOIRE (au moins 0)

    console.log("📦 Envoi trip :", Object.fromEntries(fd.entries()));

    const res = await fetch(`${API_BASE}/add-trip.php`, {
      method: "POST",
      credentials: "include",
      body: fd
    });

    const data = await res.json().catch(() => null);
    console.log("STATUS:", res.status);
    console.log("BODY:", data);

    if (!res.ok) {
      if (msg) msg.textContent = "❌ " + (data?.message || "Erreur " + res.status);
      return;
    }

    if (data.notConnected) {
      window.location.href = data.redirect || "/signin";
      return;
    }

    if (!data.success) {
      if (msg) msg.textContent = "❌ " + (data.message || data.error || "Erreur");
      return;
    }

    if (msg) msg.textContent = "✅ Demande publiée (trip_id " + (data.trip_id || "?") + ")";
    form.reset();

  } catch (err) {
    console.error(err);
    if (msg) msg.textContent = "❌ Erreur réseau";
  }
});


  function makeDateHeure(date, time) {
    if (!date || !time) return "";
    return `${date} ${time}:00`;
  }
}
