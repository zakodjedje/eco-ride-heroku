export async function initDetailCovoit() {
  console.log("🔎 init detail covoit");
  const box = document.getElementById("trip-detail");
  const id  = sessionStorage.getItem("selected_trip_id");

  if (!id) {
    box.textContent = "Aucun trajet sélectionné.";
    return;
  }

  try {
    const r = await fetch(`${API_BASE}/get-trip-detail.php?trip_id=${encodeURIComponent(id)}`, {
      credentials: "include"
    });
    const data = await r.json();

    if (!data.ok) {
      box.textContent = data.error || "Impossible de charger le détail.";
      return;
    }

    const t = data.trip;
    box.innerHTML = `
      <div class="card">
        <div class="card-body">
          <div><strong>${t.depart}</strong> → <strong>${t.arrivee}</strong></div>
          <div class="text-muted small">Départ: ${t.depart_at || "-"}</div>
          <div class="small">Prix: ${t.price_eur != null ? t.price_eur+"€" : "-"}</div>
          <hr>
          <div class="small">Chauffeur: ${t.driver_username ?? "-"}</div>
          <div class="small">Note: ${t.driver_note != null ? t.driver_note+"/10" : "-"}</div>
        </div>
      </div>
    `;
  } catch (e) {
    console.error(e);
    box.textContent = "Erreur réseau.";
  }
}
