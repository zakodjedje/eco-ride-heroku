export function initCovoiturage() {
  console.log("✅ JS covoiturage initialisé");

  const form = document.getElementById("form-covoiturage");
  const msg  = document.getElementById("covoit-msg");
  const list = document.getElementById("covoit-results");

  if (!form || !list) {
    console.error("❌ Formulaire ou conteneur résultats manquant");
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const depart     = document.getElementById("PseudoInput").value.trim();
    const arrivee    = document.getElementById("arrivéInput").value.trim();
    const date       = document.getElementById("dateInput").value;
    const roleSel    = document.getElementById("role").value; // "user" ou "driver"
    const filterType = document.getElementById("filterType").value;

    const role = roleSel === "driver" ? "driver" : "rider";

    if (!depart || !arrivee || !date) {
      if (msg) msg.textContent = "❌ Remplis départ, arrivée et date.";
      return;
    }

    if (msg) msg.textContent = "🔎 Recherche en cours…";
    list.innerHTML = "";

    try {
      const res = await fetch(`${API_BASE}/search-covoiturage.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ depart, arrivee, date, role, filterType })
      });
      const data = await res.json();

      if (data.notConnected) {
        location.href = data.redirect || "/signin";
        return;
      }

      if (!data.success) {
        if (msg) msg.textContent = data.message || "❌ Aucun chauffeur disponible pour ce trajet.";
        return;
      }

      const items = Array.isArray(data.items) ? data.items : [];
      if (items.length === 0) {
        if (msg) msg.textContent = "❌ Aucun résultat.";
        return;
      }

      if (msg) msg.textContent = `✅ ${items.length} offre(s) trouvée(s).`;

      // rendu simple en cartes Bootstrap
      list.innerHTML = items.map(it => {
        const prix = (it.price_eur != null) ? `${it.price_eur}€` : "-";
        const note = (it.driver_note != null) ? `${it.driver_note}/10` : "-";
        const dateTxt = it.depart_at || it.date || "-";
        return `
          <div class="card mb-3" data-id="${it.id}">
            <div class="card-body d-flex justify-content-between align-items-center">
              <div>
                <div><strong>${it.depart}</strong> → <strong>${it.arrivee}</strong></div>
                <div class="text-muted small">${dateTxt}</div>
                <div class="small">Chauffeur: ${it.driver_username ?? "-"}</div>
                <div class="small">Prix: ${prix} | Note: ${note}</div>
              </div>
              <button class="btn btn-outline-primary btn-sm" data-action="detail" data-id="${it.id}">
                Voir détail
              </button>
            </div>
          </div>`;
      }).join("");

    } catch (err) {
      console.error(err);
      if (msg) msg.textContent = "❌ Erreur serveur.";
    }
  });

  // clic sur “Voir détail”
  list.addEventListener("click", (e) => {
    const btn = e.target.closest('button[data-action="detail"]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (!id) return;
    sessionStorage.setItem("selected_trip_id", id);
    // on laisse la SPA router : l’URL /detailCovoit sera réécrite vers l’index
    location.href = "/detailCovoit";
  });

  // Publier demande rider (option)
  const btnPublish = document.getElementById("btn-publier-demande");
  if (btnPublish) {
    btnPublish.addEventListener("click", async () => {
      const depart  = document.getElementById("PseudoInput").value.trim();
      const arrivee = document.getElementById("arrivéInput").value.trim();
      const date    = document.getElementById("dateInput").value;
      const timeEl  = document.getElementById("timeInput");
      const time    = timeEl ? timeEl.value : "";
      const dateHeure = (date && time) ? `${date} ${time}:00` : "";

      if (!depart || !arrivee || !dateHeure) {
        if (msg) msg.textContent = "❌ Remplis départ, arrivée, date et heure.";
        return;
      }

      if (msg) msg.textContent = "Envoi…";
      try {
        const fd = new FormData();
        fd.append("role", "rider");
        fd.append("depart", depart);
        fd.append("arrivee", arrivee);
        fd.append("date-heure", dateHeure);

        const res = await fetch(`${API_BASE}/add-trip.php`, {
          method: "POST",
          credentials: "include",
          body: fd
        });
        const data = await res.json();

        if (data.notConnected) { location.href = data.redirect || "/signin"; return; }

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
  }
}
